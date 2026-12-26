/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Globe,
  Hand,
  ImagePlus,
  Mic,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Smartphone,
  Square,
  Sun,
  Trash2,
  Upload,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ExportVoiceSource,
  ManualPlatform,
  ManualProject,
  ManualStep,
  PlaybackMode,
  StepScreenType,
  VoiceAccent,
  VoiceTone,
  WorkspaceView,
} from '../types';
import { createBlankManual, createNewStep, makeId } from '../data/defaultManuals';
import {
  compressImageFile,
  loadActiveManualId,
  loadManuals,
  loadThemePreference,
  parseImportedManualFile,
  readFileAsDataUrl,
  saveActiveManualId,
  saveManuals,
  saveThemePreference,
} from '../utils/storage';
import { audio } from '../utils/audio';
import { exportCallirrhoeVideo, ExportProgress } from '../utils/videoExporter';
import PhonePreview from './PhonePreview';
import ManualGuideView from './ManualGuideView';
import ManualExportPanel from './ManualExportPanel';

const ACCENT_OPTIONS: { id: VoiceAccent; label: string; shortLabel: string }[] = [
  { id: 'hi-IN', label: 'हिन्दी (India)', shortLabel: 'Hindi' },
  { id: 'en-IN', label: 'Indian English', shortLabel: 'EN (IN)' },
  { id: 'en-US', label: 'English (US)', shortLabel: 'EN (US)' },
];

const TONE_OPTIONS: { id: VoiceTone; label: string; sublabel: string }[] = [
  { id: 'browser-male', label: 'Indian Male', sublabel: 'Instant · No Limit' },
  { id: 'callirrhoe', label: 'Callirrhoe', sublabel: 'Gemini HD (10/day Free)' },
];

const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25];

const SCREEN_TYPE_OPTIONS: { id: StepScreenType; label: string }[] = [
  { id: 'upload', label: 'My Screenshot' },
  { id: 'builtin-home', label: 'Home Template' },
  { id: 'builtin-live', label: 'Live Classes Template' },
  { id: 'builtin-zoom', label: 'Zoom Template' },
];

type InspectorTab = 'content' | 'screen' | 'voice';

export default function ManualBuilderApp() {
  const [manuals, setManuals] = useState<ManualProject[]>(() => loadManuals());
  const [activeManualId, setActiveManualId] = useState<string>(() => {
    const initial = loadManuals();
    return loadActiveManualId(initial[0]?.id ?? '');
  });
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('build');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('content');
  const [stepSearch, setStepSearch] = useState('');
  const [editingHand, setEditingHand] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Voice & playback state
  const [accent, setAccent] = useState<VoiceAccent>('hi-IN');
  const [voiceTone, setVoiceTone] = useState<VoiceTone>('browser-male');
  const [voiceRate, setVoiceRate] = useState<number>(0.5);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [isVoiceLoading, setIsVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('autoplay');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUnmuted, setIsUnmuted] = useState(true);
  const [musicVol, setMusicVol] = useState(0.08);
  const [waitingInteractiveTap, setWaitingInteractiveTap] = useState(false);

  // Video export state (Callirrhoe HD or custom recorded/uploaded audio)
  const [exportVoiceSource, setExportVoiceSource] = useState<ExportVoiceSource>('callirrhoe');
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Modals state
  const [showNewManualModal, setShowNewManualModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPlatform, setNewPlatform] = useState<ManualPlatform>('web');
  const [newWebsiteUrl, setNewWebsiteUrl] = useState('');
  const [newTemplate, setNewTemplate] = useState<'mobile-guide' | 'blank'>('mobile-guide');

  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [confirmDeleteManual, setConfirmDeleteManual] = useState(false);

  const fileUploadRef = useRef<HTMLInputElement | null>(null);
  const audioUploadRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const playbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechActiveRef = useRef(false);
  const advanceRef = useRef<() => void>(() => {});

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Active manual & step derived safely
  const activeManual = useMemo(() => {
    return manuals.find((m) => m.id === activeManualId) || manuals[0];
  }, [manuals, activeManualId]);

  const safeStepIndex = Math.min(
    Math.max(0, activeStepIndex),
    Math.max(0, activeManual.steps.length - 1)
  );
  const activeStep = activeManual.steps[safeStepIndex];
  const langKey: 'hi' | 'en' = accent === 'hi-IN' ? 'hi' : 'en';
  const activeText = activeStep[langKey];

  // Sync default accent & speed when switching manuals
  useEffect(() => {
    if (!activeManual) return;
    setAccent(activeManual.defaultAccent || 'hi-IN');
    setVoiceRate(activeManual.defaultRate || 0.5);
    saveActiveManualId(activeManual.id);
    // Keep index within bounds
    setActiveStepIndex((prev) => Math.min(prev, Math.max(0, activeManual.steps.length - 1)));
  }, [activeManual.id]);

  // Persist manuals to localStorage
  useEffect(() => {
    const ok = saveManuals(manuals);
    setStorageWarning(
      ok
        ? null
        : 'Browser storage is full. Export this manual as JSON so you do not lose recent screenshots.'
    );
  }, [manuals]);

  // Load browser & free neural/natural voices for the current accent
  useEffect(() => {
    const refreshVoices = () => {
      setAvailableVoices(audio.getAvailableVoices(accent));
    };
    refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
      };
    }
  }, [accent]);

  // Clean up timers, active recording streams, & active export on unmount
  useEffect(() => {
    return () => {
      if (playbackTimerRef.current) clearTimeout(playbackTimerRef.current);
      exportAbortRef.current?.abort();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
      recordStreamRef.current?.getTracks().forEach((t) => t.stop());
      audio.stopSpeaking();
      audio.stopBackgroundMusic();
    };
  }, []);

  const clearPlaybackTimer = () => {
    if (playbackTimerRef.current) {
      clearTimeout(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
  };

  const stopPlayback = () => {
    clearPlaybackTimer();
    setIsPlaying(false);
    setWaitingInteractiveTap(false);
    speechActiveRef.current = false;
    setIsVoiceLoading(false);
    audio.stopSpeaking();
    audio.stopBackgroundMusic();
  };

  const mutateActiveManual = (updater: (manual: ManualProject) => ManualProject) => {
    setManuals((prev) =>
      prev.map((m) =>
        m.id === activeManual.id
          ? { ...updater(m), updatedAt: new Date().toISOString() }
          : m
      )
    );
  };

  const updateActiveStep = (updater: (step: ManualStep) => ManualStep) => {
    mutateActiveManual((manual) => ({
      ...manual,
      steps: manual.steps.map((s, idx) => (idx === safeStepIndex ? updater(s) : s)),
    }));
  };

  const updateStepLocaleField = (
    field: keyof ManualStep['en'],
    value: string
  ) => {
    updateActiveStep((step) => ({
      ...step,
      [langKey]: {
        ...step[langKey],
        [field]: value,
      },
    }));
  };

  const speakStep = (
    step: ManualStep,
    targetAccent: VoiceAccent,
    targetRate: number,
    targetTone: VoiceTone,
    onDone?: () => void
  ) => {
    const key = targetAccent === 'hi-IN' ? 'hi' : 'en';
    const text = step[key].voiceover.trim();
    setVoiceError(null);

    if (step.customAudioDataUrl) {
      audio.init();
      audio.resume();
      speechActiveRef.current = true;
      audio.playCustomAudio(step.customAudioDataUrl, {
        rate: targetRate,
        onLoadingChange: (loading) => setIsVoiceLoading(loading),
        onStart: () => {
          speechActiveRef.current = true;
        },
        onEnd: () => {
          speechActiveRef.current = false;
          if (onDone) {
            playbackTimerRef.current = setTimeout(onDone, 450);
          }
        },
        onError: (msg) => {
          setVoiceError(msg);
          speechActiveRef.current = false;
          setIsVoiceLoading(false);
        },
      });
      return;
    }

    if (!text) {
      speechActiveRef.current = false;
      setIsVoiceLoading(false);
      if (onDone) {
        playbackTimerRef.current = setTimeout(onDone, Math.max(1500, step.duration * 1000));
      }
      return;
    }

    audio.init();
    audio.resume();
    speechActiveRef.current = true;

    audio.speak(text, {
      accent: targetAccent,
      rate: targetRate,
      tone: targetTone,
      onLoadingChange: (loading) => setIsVoiceLoading(loading),
      onStart: () => {
        speechActiveRef.current = true;
      },
      onEnd: () => {
        speechActiveRef.current = false;
        if (onDone) {
          playbackTimerRef.current = setTimeout(onDone, 450);
        }
      },
      onError: (msg) => {
        setVoiceError(msg);
        speechActiveRef.current = false;
        setIsVoiceLoading(false);
      },
    });
  };

  const playStepAt = (
    index: number,
    targetAccent = accent,
    targetRate = voiceRate,
    targetTone = voiceTone,
    mode = playbackMode
  ) => {
    clearPlaybackTimer();
    const step = activeManual.steps[index];
    if (!step) {
      stopPlayback();
      return;
    }

    setActiveStepIndex(index);
    setWaitingInteractiveTap(false);

    const isLast = index >= activeManual.steps.length - 1;
    const afterSpeech = () => {
      if (mode === 'interactive' && step.showHand && !isLast) {
        setWaitingInteractiveTap(true);
        setIsPlaying(false);
        return;
      }
      if (!isLast) {
        advanceRef.current();
      } else {
        setIsPlaying(false);
        audio.stopBackgroundMusic();
      }
    };

    if (isUnmuted) {
      speakStep(step, targetAccent, targetRate, targetTone, afterSpeech);
    } else {
      playbackTimerRef.current = setTimeout(afterSpeech, Math.max(1800, step.duration * 1000));
    }
  };

  advanceRef.current = () => {
    if (safeStepIndex < activeManual.steps.length - 1) {
      playStepAt(safeStepIndex + 1);
    } else {
      stopPlayback();
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    setEditingHand(false);
    setIsPlaying(true);
    audio.init();
    audio.resume();
    if (isUnmuted && musicVol > 0) {
      audio.setMusicVolume(musicVol);
      audio.startBackgroundMusic();
    }
    playStepAt(safeStepIndex);
  };

  const handleRestartPlay = () => {
    setEditingHand(false);
    setIsPlaying(true);
    audio.init();
    audio.resume();
    if (isUnmuted && musicVol > 0) {
      audio.setMusicVolume(musicVol);
      audio.startBackgroundMusic();
    }
    playStepAt(0);
  };

  const handleStepSelect = (index: number) => {
    setEditingHand(false);
    setActiveStepIndex(index);
    if (isPlaying) {
      playStepAt(index);
    } else {
      clearPlaybackTimer();
      setWaitingInteractiveTap(false);
      audio.stopSpeaking();
    }
  };

  const handleHandTapInPreview = () => {
    audio.playTapSound();
    if (workspaceView === 'play' && safeStepIndex < activeManual.steps.length - 1) {
      setIsPlaying(true);
      playStepAt(safeStepIndex + 1);
    }
  };

  const handleTestVoice = () => {
    audio.init();
    audio.resume();
    setIsUnmuted(true);
    setVoiceError(null);
    speakStep(activeStep, accent, voiceRate, voiceTone);
  };

  const handleSwitchToDeviceVoiceNow = () => {
    setVoiceTone('browser-male');
    setVoiceError(null);
    audio.setVoiceTone('browser-male');
    speakStep(activeStep, accent, voiceRate, 'browser-male');
  };

  // Step CRUD
  const handleAddStep = () => {
    const nextNumber = activeManual.steps.length + 1;
    const step = createNewStep(nextNumber, 'upload');
    mutateActiveManual((m) => ({ ...m, steps: [...m.steps, step] }));
    setActiveStepIndex(activeManual.steps.length);
    setEditingHand(false);
    setWorkspaceView('build');
    setInspectorTab('content');
  };

  const handleDuplicateStep = (index: number) => {
    const source = activeManual.steps[index];
    if (!source) return;
    const copy: ManualStep = {
      ...source,
      id: makeId('step'),
      handPos: { ...source.handPos },
      en: { ...source.en, title: source.en.title ? `${source.en.title} (Copy)` : '' },
      hi: { ...source.hi, title: source.hi.title ? `${source.hi.title} (कॉपी)` : '' },
    };
    mutateActiveManual((m) => {
      const next = [...m.steps];
      next.splice(index + 1, 0, copy);
      return { ...m, steps: next };
    });
    setActiveStepIndex(index + 1);
  };

  const handleDeleteStep = (index: number) => {
    if (activeManual.steps.length <= 1) return;
    mutateActiveManual((m) => ({
      ...m,
      steps: m.steps.filter((_, i) => i !== index),
    }));
    setActiveStepIndex((prev) => Math.max(0, prev >= index ? prev - 1 : prev));
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= activeManual.steps.length) return;
    mutateActiveManual((m) => {
      const next = [...m.steps];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...m, steps: next };
    });
    setActiveStepIndex(target);
  };

  const handleUploadScreenshot = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setStorageWarning('Please choose a PNG, JPG, or WEBP image file.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      updateActiveStep((step) => ({
        ...step,
        screenType: 'upload',
        screenshotDataUrl: dataUrl,
      }));
      setStorageWarning(null);
    } catch (err) {
      setStorageWarning(err instanceof Error ? err.message : 'Failed to load screenshot.');
    }
  };

  const handleUploadCustomAudio = async (file: File) => {
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|webm|aac)$/i.test(file.name)) {
      setAudioError('Please choose an MP3, WAV, M4A, OGG, or WEBP/WEBM audio file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setAudioError('Audio clip is larger than 4 MB. Please use a shorter clip so browser storage stays healthy.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      updateActiveStep((step) => ({
        ...step,
        customAudioDataUrl: dataUrl,
        customAudioName: file.name,
      }));
      setAudioError(null);
      setVoiceError(null);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Could not read audio file.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingAudio(false);
  };

  const handleStartRecording = async () => {
    setAudioError(null);
    setVoiceError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setAudioError('Microphone recording is not supported in this browser. Upload an MP3 or WAV clip instead.');
      return;
    }
    try {
      audio.stopSpeaking();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordStreamRef.current = stream;
      recordChunksRef.current = [];
      const targetStepId = activeStep.id;
      const targetStepNum = safeStepIndex + 1;

      const mimeType = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : undefined;
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        recordStreamRef.current = null;
        const blob = new Blob(recordChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) return;
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          mutateActiveManual((manual) => ({
            ...manual,
            steps: manual.steps.map((s) =>
              s.id === targetStepId
                ? {
                    ...s,
                    customAudioDataUrl: dataUrl,
                    customAudioName: `Recorded Step ${targetStepNum}`,
                  }
                : s
            ),
          }));
        };
        reader.onerror = () => setAudioError('Failed to save recorded audio.');
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setIsRecordingAudio(true);
    } catch {
      setAudioError('Microphone access was denied. Allow mic permission in your browser or upload an audio file.');
      setIsRecordingAudio(false);
    }
  };

  // Manual CRUD
  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createBlankManual(
      newTitle,
      newDescription,
      newAuthor,
      newTemplate,
      newPlatform,
      newPlatform === 'web' ? newWebsiteUrl : undefined
    );
    setManuals((prev) => [created, ...prev]);
    setActiveManualId(created.id);
    setActiveStepIndex(0);
    setWorkspaceView('build');
    setEditingHand(false);
    setShowNewManualModal(false);
    setNewTitle('');
    setNewDescription('');
    setNewAuthor('');
    setNewWebsiteUrl('');
    setNewPlatform('web');
    setNewTemplate('mobile-guide');
  };

  const handleDeleteActiveManual = () => {
    if (manuals.length <= 1) return;
    const remaining = manuals.filter((m) => m.id !== activeManual.id);
    setManuals(remaining);
    setActiveManualId(remaining[0].id);
    setActiveStepIndex(0);
    setConfirmDeleteManual(false);
    setShowSettingsModal(false);
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const imported = await parseImportedManualFile(file);
      setManuals((prev) => [imported, ...prev]);
      setActiveManualId(imported.id);
      setActiveStepIndex(0);
      setImportNotice(`Imported "${imported.title}" with ${imported.steps.length} steps.`);
    } catch (err) {
      setImportNotice(err instanceof Error ? err.message : 'Could not import manual file.');
    }
  };

  // Video download (Callirrhoe HD or custom recorded/uploaded audio)
  const handleExportVideo = async (overrideSource?: ExportVoiceSource) => {
    if (isExportingVideo) return;
    const sourceToUse = overrideSource ?? exportVoiceSource;
    stopPlayback();
    setExportError(null);
    setExportSuccess(null);
    setExportProgress({
      phase: 'audio',
      percent: 2,
      label:
        sourceToUse === 'custom-audio'
          ? 'Loading your recorded/uploaded voice clips...'
          : 'Preparing Callirrhoe voiceover...',
    });
    setIsExportingVideo(true);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const scenes = activeManual.steps.map((step, idx) => {
        const text = step[langKey];
        return {
          id: idx + 1,
          name: text.label || `Step ${idx + 1}`,
          title: text.title,
          subtitle: text.instruction,
          voiceover: text.voiceover,
          customAudioDataUrl: step.customAudioDataUrl,
          duration: step.duration,
          screenType: step.screenType,
          screenshotDataUrl: step.screenshotDataUrl,
          fit: step.fit,
          showHand: step.showHand,
          handPos: step.handPos,
        };
      });

      const result = await exportCallirrhoeVideo({
        scenes,
        accent,
        rate: voiceRate,
        platform: activeManual.platform,
        websiteUrl: activeManual.websiteUrl,
        voiceSource: sourceToUse,
        filenamePrefix: activeManual.title,
        signal: controller.signal,
        onProgress: (p) => setExportProgress(p),
      });

      const sizeMb = (result.sizeBytes / (1024 * 1024)).toFixed(1);
      const voiceLabel = sourceToUse === 'custom-audio' ? 'your custom audio' : 'Callirrhoe voice';
      setExportSuccess(
        `Downloaded ${result.filename} (${result.durationSec}s · ${sizeMb} MB) with ${voiceLabel}.`
      );
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setExportError('Video export cancelled.');
      } else {
        setExportError(
          err instanceof Error ? err.message : 'Unable to export tutorial video.'
        );
      }
    } finally {
      exportAbortRef.current = null;
      setIsExportingVideo(false);
    }
  };

  const filteredSteps = useMemo(() => {
    const q = stepSearch.trim().toLowerCase();
    return activeManual.steps
      .map((step, index) => ({ step, index }))
      .filter(({ step, index }) => {
        if (!q) return true;
        const t = step[langKey];
        return (
          t.title.toLowerCase().includes(q) ||
          t.label.toLowerCase().includes(q) ||
          t.instruction.toLowerCase().includes(q) ||
          `step ${index + 1}`.includes(q)
        );
      });
  }, [activeManual.steps, stepSearch, langKey]);

  const handleViewChange = (next: WorkspaceView) => {
    if (next !== 'play') stopPlayback();
    setEditingHand(false);
    setWorkspaceView(next);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Hidden global screenshot input */}
      <input
        ref={fileUploadRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void handleUploadScreenshot(file);
        }}
      />

      {/* Hidden global custom audio upload input */}
      <input
        ref={audioUploadRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.aac"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void handleUploadCustomAudio(file);
        }}
      />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleViewChange('build')}
          className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          ManualCraft
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav aria-label="Workspace views" className="flex items-center gap-5 sm:gap-7">
          {(
            [
              { id: 'build', label: 'Build' },
              { id: 'play', label: 'Play' },
              { id: 'guide', label: 'Guide' },
              { id: 'export', label: 'Export' },
            ] as { id: WorkspaceView; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleViewChange(item.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                workspaceView === item.id
                  ? 'text-blue-600 dark:text-blue-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
              {workspaceView === item.id && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={() => setShowNewManualModal(true)}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Manual</span>
          <span className="sm:hidden">New</span>
        </button>
      </header>

      {/* Secondary Studio Context Bar */}
      <div className="no-print px-4 sm:px-6 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <select
            aria-label="Select manual"
            value={activeManual.id}
            onChange={(e) => {
              stopPlayback();
              setActiveManualId(e.target.value);
              setActiveStepIndex(0);
              setEditingHand(false);
            }}
            className="max-w-[240px] sm:max-w-[320px] truncate rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          >
            {manuals.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setConfirmDeleteManual(false);
              setShowSettingsModal(true);
            }}
            aria-label="Manual settings"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
          </button>

          <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {activeManual.steps.length} {activeManual.steps.length === 1 ? 'step' : 'steps'}
          </span>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          {/* Quick Mobile / Web Switcher */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => mutateActiveManual((m) => ({ ...m, platform: 'mobile' }))}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                activeManual.platform === 'mobile'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => mutateActiveManual((m) => ({ ...m, platform: 'web' }))}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                activeManual.platform === 'web'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Web</span>
            </button>
          </div>

          <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
            {ACCENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setAccent(opt.id);
                  audio.setAccent(opt.id);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  accent === opt.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {storageWarning && (
        <div className="no-print px-4 sm:px-6 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
          <span>{storageWarning}</span>
          <button
            type="button"
            onClick={() => setStorageWarning(null)}
            className="font-semibold hover:underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Workspace Area */}
      <main className="flex-1 flex flex-col">
        {workspaceView === 'build' && (
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)_360px] min-h-[calc(100vh-110px)]">
            {/* Left Sidebar: Step List */}
            <aside className="bg-white dark:bg-slate-900 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">Steps</h2>
                  <button
                    type="button"
                    onClick={handleAddStep}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-semibold transition-opacity flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Step</span>
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={stepSearch}
                    onChange={(e) => setStepSearch(e.target.value)}
                    placeholder="Filter steps..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5 max-h-[280px] lg:max-h-none">
                {filteredSteps.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8 px-4">
                    No steps match your filter.
                  </p>
                ) : (
                  filteredSteps.map(({ step, index }) => {
                    const isSelected = index === safeStepIndex;
                    const t = step[langKey];
                    return (
                      <div
                        key={step.id}
                        className={`group rounded-xl border p-2.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50/80 dark:bg-blue-950/35 border-blue-200 dark:border-blue-800'
                            : 'bg-white dark:bg-slate-900 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                        onClick={() => handleStepSelect(index)}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`w-6 h-6 rounded-md text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5 ${
                              isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {index + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-xs font-semibold truncate ${
                                isSelected
                                  ? 'text-blue-900 dark:text-blue-200'
                                  : 'text-slate-800 dark:text-slate-100'
                              } ${langKey === 'hi' ? 'font-hindi' : ''}`}
                            >
                              {t.title || t.label || `Step ${index + 1}`}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {step.screenType === 'upload'
                                ? step.screenshotDataUrl
                                  ? 'Screenshot'
                                  : 'No image'
                                : step.screenType === 'builtin-home'
                                  ? 'Home template'
                                  : step.screenType === 'builtin-live'
                                    ? 'Live template'
                                    : 'Zoom template'}
                              {step.showHand ? ' · Hand' : ''}
                              {step.customAudioDataUrl ? ' · Audio' : ''}
                            </p>
                          </div>
                        </div>

                        <div
                          className="mt-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveStep(index, -1)}
                            aria-label="Move step up"
                            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === activeManual.steps.length - 1}
                            onClick={() => handleMoveStep(index, 1)}
                            aria-label="Move step down"
                            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateStep(index)}
                            aria-label="Duplicate step"
                            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={activeManual.steps.length <= 1}
                            onClick={() => handleDeleteStep(index)}
                            aria-label="Delete step"
                            className="p-1 rounded text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Center Canvas: 6-Inch Phone or 16:10 Desktop Browser Preview */}
            <section className="flex flex-col items-center justify-center px-4 sm:px-8 py-6 gap-4 bg-slate-100/70 dark:bg-slate-950">
              <div
                className={`w-full ${
                  activeManual.platform === 'web' ? 'max-w-[680px]' : 'max-w-[330px]'
                } flex items-center justify-between text-xs text-slate-600 dark:text-slate-400`}
              >
                <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  Step {safeStepIndex + 1} of {activeManual.steps.length}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeStepIndex === 0}
                    onClick={() => handleStepSelect(safeStepIndex - 1)}
                    aria-label="Previous step"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safeStepIndex === activeManual.steps.length - 1}
                    onClick={() => handleStepSelect(safeStepIndex + 1)}
                    aria-label="Next step"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <PhonePreview
                step={activeStep}
                stepNumber={safeStepIndex + 1}
                platform={activeManual.platform}
                websiteUrl={activeManual.websiteUrl}
                editingHand={editingHand}
                onUpdateHandPos={(pos) =>
                  updateActiveStep((s) => ({ ...s, showHand: true, handPos: pos }))
                }
                onUploadClick={() => fileUploadRef.current?.click()}
              />

              {/* Clean Hand Position Toolbar Below Frame */}
              <div
                className={`w-full ${
                  activeManual.platform === 'web' ? 'max-w-[680px]' : 'max-w-[330px]'
                } bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2`}
              >
                <div className="min-w-0 text-xs">
                  {editingHand ? (
                    <span className="font-mono font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                      X {activeStep.handPos.x.toFixed(0)}% · Y {activeStep.handPos.y.toFixed(0)}%
                    </span>
                  ) : (
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={activeStep.showHand}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          updateActiveStep((s) => ({ ...s, showHand: checked }));
                          if (!checked) setEditingHand(false);
                        }}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        Show hand
                      </span>
                    </label>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {editingHand && (
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveStep((s) => ({ ...s, handPos: { x: 50, y: 55 } }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!editingHand && !activeStep.showHand) {
                        updateActiveStep((s) => ({ ...s, showHand: true }));
                      }
                      setEditingHand((prev) => !prev);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      editingHand
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" />
                    <span>{editingHand ? 'Done' : 'Move Hand'}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Right Inspector Panel */}
            <aside className="bg-white dark:bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 flex flex-col">
              <div className="p-3 border-b border-slate-200 dark:border-slate-800">
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {(
                    [
                      { id: 'content', label: 'Content' },
                      { id: 'screen', label: 'Screen' },
                      { id: 'voice', label: 'Voice' },
                    ] as { id: InspectorTab; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInspectorTab(t.id)}
                      className={`py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        inspectorTab === t.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {inspectorTab === 'content' && (
                  <div className={`space-y-4 ${langKey === 'hi' ? 'font-hindi' : ''}`}>
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Editing {langKey === 'hi' ? 'Hindi text' : 'English text'}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums">
                        Step {safeStepIndex + 1}
                      </span>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Step label
                      </span>
                      <input
                        type="text"
                        value={activeText.label}
                        onChange={(e) => updateStepLocaleField('label', e.target.value)}
                        placeholder="e.g. Step 1"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Title
                      </span>
                      <input
                        type="text"
                        value={activeText.title}
                        onChange={(e) => updateStepLocaleField('title', e.target.value)}
                        placeholder="Leave empty to hide"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Written instruction
                      </span>
                      <textarea
                        rows={3}
                        value={activeText.instruction}
                        onChange={(e) => updateStepLocaleField('instruction', e.target.value)}
                        placeholder="Explain clearly what the user should do"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y leading-relaxed"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Voiceover script
                      </span>
                      <textarea
                        rows={3}
                        value={activeText.voiceover}
                        onChange={(e) => updateStepLocaleField('voiceover', e.target.value)}
                        placeholder="Leave empty to keep this step silent"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y leading-relaxed"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Helpful tip (optional)
                      </span>
                      <input
                        type="text"
                        value={activeText.tip}
                        onChange={(e) => updateStepLocaleField('tip', e.target.value)}
                        placeholder="Shown in Guide & HTML/PDF export"
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </label>

                    <label className="block space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Silent duration
                        </span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {activeStep.duration.toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min="2"
                        max="12"
                        step="0.5"
                        value={activeStep.duration}
                        onChange={(e) =>
                          updateActiveStep((s) => ({ ...s, duration: parseFloat(e.target.value) }))
                        }
                        className="w-full accent-blue-600"
                      />
                    </label>
                  </div>
                )}

                {inspectorTab === 'screen' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Screen source
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {SCREEN_TYPE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateActiveStep((s) => ({ ...s, screenType: opt.id }))}
                            className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                              activeStep.screenType === opt.id
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-700 dark:text-blue-300'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Screenshot image
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileUploadRef.current?.click()}
                          className="flex-1 px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-semibold transition-opacity flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ImagePlus className="w-4 h-4" />
                          <span>{activeStep.screenshotDataUrl ? 'Replace Image' : 'Upload Image'}</span>
                        </button>
                        {activeStep.screenshotDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveStep((s) => ({ ...s, screenshotDataUrl: undefined }))
                            }
                            aria-label="Remove screenshot"
                            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {activeStep.screenshotDataUrl && (
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => updateActiveStep((s) => ({ ...s, fit: 'contain' }))}
                            className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                              activeStep.fit === 'contain'
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            Fit Whole
                          </button>
                          <button
                            type="button"
                            onClick={() => updateActiveStep((s) => ({ ...s, fit: 'cover' }))}
                            className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                              activeStep.fit === 'cover'
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            Fill Frame
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Pointing hand position
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            if (!activeStep.showHand) {
                              updateActiveStep((s) => ({ ...s, showHand: true }));
                            }
                            setEditingHand((prev) => !prev);
                          }}
                          className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          {editingHand
                            ? 'Done placing'
                            : activeManual.platform === 'web'
                              ? 'Drag on screen'
                              : 'Drag on phone'}
                        </button>
                      </div>

                      <label className="block space-y-1">
                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>Horizontal (X)</span>
                          <span className="font-mono tabular-nums">{activeStep.handPos.x.toFixed(1)}%</span>
                        </div>
                        <input
                          type="range"
                          min="4"
                          max="96"
                          step="0.5"
                          value={activeStep.handPos.x}
                          onChange={(e) =>
                            updateActiveStep((s) => ({
                              ...s,
                              showHand: true,
                              handPos: { ...s.handPos, x: parseFloat(e.target.value) },
                            }))
                          }
                          className="w-full accent-blue-600"
                        />
                      </label>

                      <label className="block space-y-1">
                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>Vertical (Y)</span>
                          <span className="font-mono tabular-nums">{activeStep.handPos.y.toFixed(1)}%</span>
                        </div>
                        <input
                          type="range"
                          min="4"
                          max="96"
                          step="0.5"
                          value={activeStep.handPos.y}
                          onChange={(e) =>
                            updateActiveStep((s) => ({
                              ...s,
                              showHand: true,
                              handPos: { ...s.handPos, y: parseFloat(e.target.value) },
                            }))
                          }
                          className="w-full accent-blue-600"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {inspectorTab === 'voice' && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Preview voice tone
                      </p>
                      <div className="space-y-2">
                        {TONE_OPTIONS.map((tone) => (
                          <button
                            key={tone.id}
                            type="button"
                            onClick={() => {
                              setVoiceTone(tone.id);
                              setVoiceError(null);
                              audio.setVoiceTone(tone.id);
                            }}
                            className={`w-full px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                              voiceTone === tone.id
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-900 dark:text-blue-200'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <p className="text-xs font-bold">{tone.label}</p>
                            <p className="text-[11px] opacity-75">{tone.sublabel}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {voiceTone === 'browser-male' && (
                      <label className="block space-y-1.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Browser / Natural voice
                        </span>
                        <select
                          value={selectedVoiceURI}
                          onChange={(e) => {
                            const uri = e.target.value;
                            setSelectedVoiceURI(uri);
                            audio.setPreferredVoiceURI(uri);
                          }}
                          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        >
                          <option value="">Auto (best match for accent)</option>
                          {availableVoices.map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI}>
                              {v.name} ({v.lang})
                            </option>
                          ))}
                        </select>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          Open in Microsoft Edge for free natural neural voices like Madhur, Swara, Prabhat, and Neerja.
                        </p>
                      </label>
                    )}

                    {/* Per-step real human voice clip */}
                    <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Step {safeStepIndex + 1} real human voice (free)
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          Record yourself or upload MP3/WAV from free tools like Edge-TTS, Kokoro, or Sarvam AI.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {isRecordingAudio ? (
                          <button
                            type="button"
                            onClick={handleStopRecording}
                            className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>Stop Recording</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleStartRecording()}
                            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            <span>Record Voice</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => audioUploadRef.current?.click()}
                          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/70 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Audio</span>
                        </button>
                      </div>

                      {activeStep.customAudioDataUrl && (
                        <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-800 dark:text-slate-100 truncate">
                              {activeStep.customAudioName || `Step ${safeStepIndex + 1} audio`}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">
                              Custom audio plays automatically
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleTestVoice()}
                              className="px-2 py-1 rounded bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-semibold cursor-pointer"
                            >
                              Play Clip
                            </button>
                            <button
                              type="button"
                              aria-label="Remove audio clip"
                              onClick={() =>
                                updateActiveStep((s) => ({
                                  ...s,
                                  customAudioDataUrl: undefined,
                                  customAudioName: undefined,
                                }))
                              }
                              className="p-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {audioError && (
                        <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
                          {audioError}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Speech speed
                        </span>
                        <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                          {voiceRate}x
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {SPEED_OPTIONS.map((r) => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => {
                              setVoiceRate(r);
                              audio.setVoiceRate(r);
                            }}
                            className={`py-1.5 rounded-lg border text-xs font-mono font-semibold tabular-nums cursor-pointer ${
                              voiceRate === r
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                            }`}
                          >
                            {r}x
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleTestVoice}
                      className="w-full py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-semibold transition-opacity flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>{isVoiceLoading ? 'Loading voice...' : 'Test Current Step Voice'}</span>
                    </button>

                    {voiceError && (
                      <div className="rounded-lg bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 p-3 space-y-2 text-xs text-rose-800 dark:text-rose-200">
                        <p className="leading-relaxed">{voiceError}</p>
                        {voiceTone === 'callirrhoe' && (
                          <button
                            type="button"
                            onClick={handleSwitchToDeviceVoiceNow}
                            className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            Use Device Voice Now
                          </button>
                        )}
                      </div>
                    )}

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      In <span className="font-semibold text-slate-700 dark:text-slate-200">Export</span>, download videos using either <span className="font-semibold text-slate-700 dark:text-slate-200">Callirrhoe (Gemini HD)</span> or your own recorded/uploaded voice clips.
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}

        {workspaceView === 'play' && (
          <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8 lg:gap-12">
            <div
              className={`w-full ${
                activeManual.platform === 'web' ? 'max-w-[680px]' : 'max-w-[340px]'
              } shrink-0 flex flex-col items-center gap-3`}
            >
              <PhonePreview
                step={activeStep}
                stepNumber={safeStepIndex + 1}
                platform={activeManual.platform}
                websiteUrl={activeManual.websiteUrl}
                onHandTap={handleHandTapInPreview}
                onGoBack={() => handleStepSelect(0)}
                onFinishDemo={() => handleStepSelect(activeManual.steps.length - 1)}
              />
              {waitingInteractiveTap && (
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 text-center">
                  {activeManual.platform === 'web'
                    ? 'Click the pointing hand on the screen to continue'
                    : 'Tap the pointing hand on the screen to continue'}
                </p>
              )}
            </div>

            <div className="w-full flex-1 min-w-0 max-w-xl space-y-6">
              <div className="space-y-1.5">
                <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] ${langKey === 'hi' ? 'font-hindi' : ''}`}>
                  {activeManual.title}
                </h1>
                {activeManual.description && (
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {activeManual.description}
                  </p>
                )}
              </div>

              {/* Active Step Caption */}
              <div className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2 ${langKey === 'hi' ? 'font-hindi' : ''}`}>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {activeText.label || `Step ${safeStepIndex + 1}`}
                  </span>
                  <span className="font-mono tabular-nums">
                    {safeStepIndex + 1} / {activeManual.steps.length}
                  </span>
                </div>
                {activeText.title && (
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {activeText.title}
                  </h2>
                )}
                {activeText.instruction && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeText.instruction}
                  </p>
                )}
                {activeText.voiceover && (
                  <p className="pt-2 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 italic leading-relaxed">
                    "{activeText.voiceover}"
                  </p>
                )}
                {voiceError && (
                  <div className="mt-2 rounded-lg bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-rose-800 dark:text-rose-200">
                    <span>{voiceError}</span>
                    {voiceTone === 'callirrhoe' && (
                      <button
                        type="button"
                        onClick={handleSwitchToDeviceVoiceNow}
                        className="shrink-0 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                      >
                        Use Device Voice Now
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Playback Controls */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setPlaybackMode('autoplay')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        playbackMode === 'autoplay'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Autoplay
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaybackMode('interactive')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        playbackMode === 'interactive'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Interactive
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {SPEED_OPTIONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setVoiceRate(r);
                          audio.setVoiceRate(r);
                        }}
                        className={`px-2 py-1 rounded-md text-xs font-mono tabular-nums cursor-pointer ${
                          voiceRate === r
                            ? 'bg-blue-600 text-white font-semibold'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step jump strip */}
                <div className="flex flex-wrap gap-1.5">
                  {activeManual.steps.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleStepSelect(idx)}
                      className={`min-w-[34px] h-8 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        idx === safeStepIndex
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="w-11 h-11 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-colors cursor-pointer"
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                      {isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current translate-x-0.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartPlay}
                      className="p-2.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label="Restart"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleTestVoice}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Test Voice
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isUnmuted;
                        setIsUnmuted(next);
                        if (!next) {
                          audio.stopSpeaking();
                          audio.setMusicVolume(0);
                        } else {
                          audio.setMusicVolume(musicVol);
                        }
                      }}
                      aria-label={isUnmuted ? 'Mute audio' : 'Unmute audio'}
                      className="text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      {isUnmuted ? (
                        musicVol > 0 ? (
                          <Volume2 className="w-4 h-4" />
                        ) : (
                          <Volume1 className="w-4 h-4" />
                        )
                      ) : (
                        <VolumeX className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="0.3"
                      step="0.02"
                      value={musicVol}
                      onChange={(e) => {
                        const v = parseFloat(e.target.value);
                        setMusicVol(v);
                        if (isUnmuted) audio.setMusicVolume(v);
                      }}
                      disabled={!isUnmuted}
                      className="w-20 accent-blue-600"
                    />
                  </div>
                </div>

                {/* Quick Download Video CTA */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {exportVoiceSource === 'custom-audio'
                      ? 'Exports with your recorded/uploaded audio'
                      : 'Exports with Callirrhoe HD voice'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceView('export');
                      void handleExportVideo();
                    }}
                    className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {exportVoiceSource === 'custom-audio'
                        ? 'Download Video (My Audio)'
                        : 'Download Video (Callirrhoe)'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {workspaceView === 'guide' && (
          <ManualGuideView
            manual={activeManual}
            accent={accent}
            onJumpToStep={(index) => {
              setActiveStepIndex(index);
              setWorkspaceView('build');
              setInspectorTab('content');
            }}
          />
        )}

        {workspaceView === 'export' && (
          <ManualExportPanel
            manual={activeManual}
            accent={accent}
            voiceRate={voiceRate}
            voiceSource={exportVoiceSource}
            onVoiceSourceChange={setExportVoiceSource}
            customAudioCount={activeManual.steps.filter((s) => Boolean(s.customAudioDataUrl)).length}
            isExportingVideo={isExportingVideo}
            exportProgress={exportProgress}
            exportError={exportError}
            exportSuccess={exportSuccess}
            onExportVideo={() => void handleExportVideo()}
            onCancelVideoExport={() => exportAbortRef.current?.abort()}
            onPrintPdf={() => {
              setWorkspaceView('guide');
              setTimeout(() => window.print(), 250);
            }}
            onImportJsonFile={(file) => void handleImportJsonFile(file)}
            importNotice={importNotice}
          />
        )}
      </main>

      {/* New Manual Modal */}
      {showNewManualModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateManual}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Create New Manual
              </h2>
              <button
                type="button"
                onClick={() => setShowNewManualModal(false)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Manual title
              </span>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. How to Submit Homework"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description (optional)
              </span>
              <textarea
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Short summary for readers"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Platform
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewPlatform('mobile')}
                  className={`p-3 rounded-lg border text-left text-xs flex items-center gap-2 cursor-pointer ${
                    newPlatform === 'mobile'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="font-bold">Mobile App</p>
                    <p className="text-[11px] opacity-75">9:19 phone</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setNewPlatform('web')}
                  className={`p-3 rounded-lg border text-left text-xs flex items-center gap-2 cursor-pointer ${
                    newPlatform === 'web'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="font-bold">Web App</p>
                    <p className="text-[11px] opacity-75">16:10 browser</p>
                  </div>
                </button>
              </div>
            </div>

            {newPlatform === 'web' && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Website URL (optional)
                </span>
                <input
                  type="text"
                  value={newWebsiteUrl}
                  onChange={(e) => setNewWebsiteUrl(e.target.value)}
                  placeholder="e.g. portal.yourcompany.com"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Author / Team (optional)
              </span>
              <input
                type="text"
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="e.g. Support Team"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Starting template
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewTemplate('mobile-guide')}
                  className={`p-3 rounded-lg border text-left text-xs cursor-pointer ${
                    newTemplate === 'mobile-guide'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <p className="font-bold">3-Step Guide</p>
                  <p className="text-[11px] opacity-75">Ready walkthrough</p>
                </button>
                <button
                  type="button"
                  onClick={() => setNewTemplate('blank')}
                  className={`p-3 rounded-lg border text-left text-xs cursor-pointer ${
                    newTemplate === 'blank'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <p className="font-bold">Blank Manual</p>
                  <p className="text-[11px] opacity-75">Start with 1 step</p>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewManualModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Create Manual
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Manual Settings
              </h2>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                aria-label="Close"
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Title
              </span>
              <input
                type="text"
                value={activeManual.title}
                onChange={(e) =>
                  mutateActiveManual((m) => ({ ...m, title: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description
              </span>
              <textarea
                rows={2}
                value={activeManual.description}
                onChange={(e) =>
                  mutateActiveManual((m) => ({ ...m, description: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Platform
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => mutateActiveManual((m) => ({ ...m, platform: 'mobile' }))}
                  className={`p-2.5 rounded-lg border text-left text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                    activeManual.platform === 'mobile'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Mobile App</span>
                </button>
                <button
                  type="button"
                  onClick={() => mutateActiveManual((m) => ({ ...m, platform: 'web' }))}
                  className={`p-2.5 rounded-lg border text-left text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                    activeManual.platform === 'web'
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>Web App</span>
                </button>
              </div>
            </div>

            {activeManual.platform === 'web' && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Website URL (optional)
                </span>
                <input
                  type="text"
                  value={activeManual.websiteUrl || ''}
                  onChange={(e) =>
                    mutateActiveManual((m) => ({ ...m, websiteUrl: e.target.value }))
                  }
                  placeholder="e.g. portal.yourcompany.com"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Author / Team
              </span>
              <input
                type="text"
                value={activeManual.author}
                onChange={(e) =>
                  mutateActiveManual((m) => ({ ...m, author: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </label>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              {manuals.length > 1 ? (
                confirmDeleteManual ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDeleteActiveManual}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteManual(false)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      Keep
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteManual(true)}
                    className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Delete manual
                  </button>
                )
              ) : (
                <span className="text-xs text-slate-400">Create another manual to delete this one</span>
              )}

              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
