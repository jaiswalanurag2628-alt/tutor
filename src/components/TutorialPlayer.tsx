/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Tv, 
  MousePointerClick, 
  Sparkles, 
  Maximize2, 
  Volume1, 
  User, 
  ListMusic,
  TvMinimalPlay,
  ArrowRight,
  Languages,
  ImagePlus,
  Trash2,
  Hand,
  Pencil,
  Check,
  X,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { audio } from '../utils/audio';
import { exportCallirrhoeVideo, ExportProgress } from '../utils/videoExporter';
import { TutorialScene, PlaybackMode, VoiceAccent, VoiceTone, ScreenKey, CustomScreenConfig, LocalizedSceneText } from '../types';
import HomeScreen from './HomeScreen';
import LiveClassScreen from './LiveClassScreen';
import ZoomScreen from './ZoomScreen';
import CustomScreenshotScreen from './CustomScreenshotScreen';
import TapHandPointer from './TapHandPointer';

// Set up the scene configuration with English and Indian Hindi scripts
const SCENES: TutorialScene[] = [
  {
    id: 1,
    name: 'Home Intro',
    duration: 4.5,
    startTime: 0,
    endTime: 4.5,
    title: 'How to Join Live Class in SchoolMitra',
    subtitle: 'Learn the simple steps to join scheduled live classrooms',
    voiceover: "Today we'll learn how to join a live class using the SchoolMitra app.",
    hi: {
      name: 'होम परिचय',
      title: 'SchoolMitra में Live Class कैसे जॉइन करें',
      subtitle: 'शेड्यूल की गई लाइव क्लास जॉइन करने के आसान स्टेप्स जानें',
      voiceover: 'आज हम सीखेंगे कि SchoolMitra ऐप से लाइव क्लास कैसे जॉइन करते हैं।'
    },
    camera: { scale: 1.1, x: 0, y: 0 },
    highlightElement: 'live-classes-icon',
    showTapCircle: false
  },
  {
    id: 2,
    name: 'Open Live Classes',
    duration: 4.5,
    startTime: 4.5,
    endTime: 9.0,
    title: 'Step 1: Open Live Classes',
    subtitle: 'Tap the Live Classes icon on your SchoolMitra dashboard',
    voiceover: "Open the SchoolMitra app and tap the Live Classes icon on the Home screen.",
    hi: {
      name: 'Live Classes खोलें',
      title: 'स्टेप 1: Live Classes खोलें',
      subtitle: 'होम स्क्रीन पर Live Classes आइकन पर टैप करें',
      voiceover: 'SchoolMitra ऐप खोलें और होम स्क्रीन पर Live Classes आइकन पर टैप करें।'
    },
    camera: { scale: 1.7, x: 0, y: -40 }, // Zoom on Live Classes icon
    highlightElement: 'live-classes-icon',
    showTapCircle: true,
    tapPosition: { x: 78, y: 64 }
  },
  {
    id: 3,
    name: 'View Scheduled Class',
    duration: 5.0,
    startTime: 9.0,
    endTime: 14.0,
    title: "Step 2: View Today's Scheduled Class",
    subtitle: 'Review subjects, teachers, and scheduled class timings',
    voiceover: "You'll see today's scheduled classes with subject, teacher and class timing.",
    hi: {
      name: 'आज की क्लास देखें',
      title: 'स्टेप 2: आज की लाइव क्लास देखें',
      subtitle: 'विषय, टीचर का नाम और क्लास का समय देखें',
      voiceover: 'यहाँ आपको आज की लाइव क्लास, विषय, टीचर और समय दिखाई देगा।'
    },
    camera: { scale: 1.15, x: 0, y: 20 }, // Zoom in on today's classes
    highlightElement: 'class-card',
    showTapCircle: false
  },
  {
    id: 4,
    name: 'Tap Join Class',
    duration: 6.5,
    startTime: 14.0,
    endTime: 20.5,
    title: 'Step 3: Tap Join Class',
    subtitle: 'Tap Join Class to launch Zoom automatically',
    voiceover: "Tap Join Class, wait a few seconds, and the Zoom meeting will open automatically. Your class will begin.",
    hi: {
      name: 'Join Class टैप करें',
      title: 'स्टेप 3: Join Class पर टैप करें',
      subtitle: 'Join Class दबाते ही Zoom मीटिंग अपने आप खुल जाएगी',
      voiceover: 'Join Class पर टैप करें। कुछ सेकंड रुकें, Zoom मीटिंग अपने आप खुल जाएगी और आपकी क्लास शुरू हो जाएगी।'
    },
    camera: { scale: 1.4, x: 0, y: -20 }, // Zoom on Join Class button
    highlightElement: 'join-class-btn',
    showTapCircle: true,
    tapPosition: { x: 50, y: 55 }
  },
  {
    id: 5,
    name: 'Happy Learning!',
    duration: 4.5,
    startTime: 20.5,
    endTime: 25.0,
    title: 'Happy Learning!',
    subtitle: 'Your virtual classroom is now open and ready',
    voiceover: "And you are ready to learn! Happy learning on SchoolMitra.",
    hi: {
      name: 'हैप्पी लर्निंग!',
      title: 'हैप्पी लर्निंग!',
      subtitle: 'आपकी वर्चुअल क्लासरूम अब शुरू हो चुकी है',
      voiceover: 'अब आप सीखने के लिए तैयार हैं! SchoolMitra पर हैप्पी लर्निंग।'
    },
    camera: { scale: 1.0, x: 0, y: 0 },
    highlightElement: 'none',
    showTapCircle: false
  }
];

const ACCENT_OPTIONS: { id: VoiceAccent; label: string; sublabel: string }[] = [
  { id: 'hi-IN', label: 'हिन्दी (India)', sublabel: 'Indian Hindi' },
  { id: 'en-IN', label: 'Indian English', sublabel: 'English (IN)' },
  { id: 'en-US', label: 'English (US)', sublabel: 'Standard EN' },
];

type TextLangKey = 'hi' | 'en';
type SceneTextOverrides = Record<string, Partial<LocalizedSceneText>>;

const STORAGE_KEY_SCREENS = 'schoolmitra_custom_screens_v1';
const STORAGE_KEY_TEXTS = 'schoolmitra_scene_texts_v1';
const STORAGE_KEY_HAND_POS = 'schoolmitra_hand_positions_v1';

const DEFAULT_HAND_POSITIONS: Record<'home' | 'live', { x: number; y: number }> = {
  home: { x: 80, y: 66 },
  live: { x: 50, y: 55 },
};

function loadSavedHandPositions(): Partial<Record<'home' | 'live', { x: number; y: number }>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_HAND_POS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<'home' | 'live', { x: number; y: number }>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const getTextLangKey = (accent: VoiceAccent): TextLangKey => (accent === 'hi-IN' ? 'hi' : 'en');
const getOverrideKey = (sceneId: number, lang: TextLangKey) => `${sceneId}:${lang}`;

const getSceneText = (
  scene: TutorialScene,
  accent: VoiceAccent,
  overrides: SceneTextOverrides = {}
): LocalizedSceneText => {
  const lang = getTextLangKey(accent);
  const base: LocalizedSceneText =
    lang === 'hi'
      ? scene.hi
      : {
          name: scene.name,
          title: scene.title,
          subtitle: scene.subtitle,
          voiceover: scene.voiceover,
        };
  const custom = overrides[getOverrideKey(scene.id, lang)];
  if (!custom) return base;
  return {
    name: custom.name ?? base.name,
    title: custom.title ?? base.title,
    subtitle: custom.subtitle ?? base.subtitle ?? '',
    voiceover: custom.voiceover ?? base.voiceover,
  };
};

function loadSavedTextOverrides(): SceneTextOverrides {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_TEXTS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SceneTextOverrides;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25];

const TONE_OPTIONS: { id: VoiceTone; label: string; sublabel: string }[] = [
  { id: 'browser-male', label: 'Indian Male', sublabel: 'Instant • No Limit' },
  { id: 'callirrhoe', label: 'Callirrhoe', sublabel: 'Gemini HD (10/day Free)' },
];

const SCREEN_META: { key: ScreenKey; label: string; scenes: string; defaultHotspot: { x: number; y: number }; hasHotspot: boolean }[] = [
  { key: 'home', label: 'Home Screen', scenes: 'Scenes 1–2', defaultHotspot: { x: 80, y: 66 }, hasHotspot: true },
  { key: 'live', label: 'Live Classes', scenes: 'Scenes 3–4', defaultHotspot: { x: 50, y: 55 }, hasHotspot: true },
  { key: 'zoom', label: 'Zoom / Class', scenes: 'Scene 5', defaultHotspot: { x: 50, y: 50 }, hasHotspot: false },
];

function loadSavedScreens(): Partial<Record<ScreenKey, CustomScreenConfig>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SCREENS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<ScreenKey, CustomScreenConfig>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Unsupported image data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        const maxWidth = 1080;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/webp', 0.94));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export default function TutorialPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('autoplay');
  const [accent, setAccent] = useState<VoiceAccent>('hi-IN');
  const [voiceTone, setVoiceTone] = useState<VoiceTone>('browser-male');
  const [voiceRate, setVoiceRate] = useState<number>(0.5);
  const [isVoiceLoading, setIsVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [autoZoomEnabled, setAutoZoomEnabled] = useState(false);
  const [customScreens, setCustomScreens] = useState<Partial<Record<ScreenKey, CustomScreenConfig>>>(() =>
    loadSavedScreens()
  );
  const [builtInHandPositions, setBuiltInHandPositions] = useState<Partial<Record<'home' | 'live', { x: number; y: number }>>>(() =>
    loadSavedHandPositions()
  );
  const [textOverrides, setTextOverrides] = useState<SceneTextOverrides>(() => loadSavedTextOverrides());
  const [isEditingText, setIsEditingText] = useState(false);
  const [textDraft, setTextDraft] = useState<LocalizedSceneText>({
    name: '',
    title: '',
    subtitle: '',
    voiceover: '',
  });
  const textOverridesRef = useRef<SceneTextOverrides>(textOverrides);
  const [editingHotspotKey, setEditingHotspotKey] = useState<ScreenKey | null>(null);
  const [screenNotice, setScreenNotice] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeScene, setActiveScene] = useState<TutorialScene>(SCENES[0]);
  const [musicVol, setMusicVol] = useState(0.12);
  const [isUnmuted, setIsUnmuted] = useState(false);
  const [audioPromptShown, setAudioPromptShown] = useState(true);
  const fileInputRefs = useRef<Partial<Record<ScreenKey, HTMLInputElement | null>>>({});
  const phoneDisplayRef = useRef<HTMLDivElement | null>(null);
  const isDraggingHandRef = useRef(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    textOverridesRef.current = textOverrides;
  }, [textOverrides]);
  
  // Ref for the player interval
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const waitingForSpeechRef = useRef(false);
  const speechStartedAtRef = useRef<number>(0);
  const playerStateRef = useRef({
    isPlaying,
    currentTime,
    playbackMode,
    accent,
    voiceTone,
    voiceRate,
    isUnmuted,
    activeScene,
  });

  // Update player state ref
  useEffect(() => {
    playerStateRef.current = {
      isPlaying,
      currentTime,
      playbackMode,
      accent,
      voiceTone,
      voiceRate,
      isUnmuted,
      activeScene,
    };
  }, [isPlaying, currentTime, playbackMode, accent, voiceTone, voiceRate, isUnmuted, activeScene]);

  const speakScene = (
    scene: TutorialScene,
    targetAccent: VoiceAccent,
    targetRate: number,
    targetTone: VoiceTone = voiceTone,
    overridesOverride?: SceneTextOverrides
  ) => {
    const resolvedText = getSceneText(
      scene,
      targetAccent,
      overridesOverride ?? textOverridesRef.current
    ).voiceover.trim();

    setVoiceError(null);
    if (!resolvedText) {
      waitingForSpeechRef.current = false;
      setIsVoiceLoading(false);
      audio.stopSpeaking();
      return;
    }

    waitingForSpeechRef.current = true;
    speechStartedAtRef.current = Date.now();
    audio.speak(resolvedText, {
      accent: targetAccent,
      rate: targetRate,
      tone: targetTone,
      onLoadingChange: (loading) => {
        setIsVoiceLoading(loading);
        if (loading) {
          waitingForSpeechRef.current = true;
          speechStartedAtRef.current = Date.now();
        }
      },
      onStart: () => {
        waitingForSpeechRef.current = true;
        speechStartedAtRef.current = Date.now();
      },
      onEnd: () => {
        waitingForSpeechRef.current = false;
      },
      onError: (message) => {
        setVoiceError(message);
        waitingForSpeechRef.current = false;
      },
    });
  };

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Sync scene based on current time
  useEffect(() => {
    const scene = SCENES.find(s => currentTime >= s.startTime && currentTime < s.endTime) || SCENES[SCENES.length - 1];
    if (scene.id !== activeScene.id) {
      setActiveScene(scene);
      // Automatically narrate the scene transition
      if (isUnmuted) {
        speakScene(scene, accent, voiceRate, voiceTone);
      }
    }
  }, [currentTime, activeScene, isUnmuted, accent, voiceRate, voiceTone]);

  // Playback Loop (waits for slow voiceover like 0.5x to finish before switching scenes)
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        const state = playerStateRef.current;
        const currentScene = state.activeScene;
        const nextTime = state.currentTime + 0.1;
        const step1PauseTime = SCENES[1].endTime - 0.3;
        const step3PauseTime = SCENES[3].endTime - 0.9;

        // If narration is still finishing at slower speeds (e.g. 0.5x), hold smoothly at end of current scene
        const speechElapsedMs = Date.now() - speechStartedAtRef.current;
        const maxWaitMs = (16000 / Math.max(0.5, state.voiceRate));
        const shouldWaitForSpeech =
          state.isUnmuted &&
          (waitingForSpeechRef.current || audio.isSpeaking()) &&
          speechElapsedMs < maxWaitMs;

        if (
          state.playbackMode === 'autoplay' &&
          shouldWaitForSpeech &&
          nextTime >= currentScene.endTime
        ) {
          setCurrentTime(Number((currentScene.endTime - 0.1).toFixed(1)));
          return;
        }
        
        // Stop autoplay during interactive taps
        if (state.playbackMode === 'interactive') {
          if (state.currentTime < step1PauseTime && nextTime >= step1PauseTime) {
            setIsPlaying(false);
            setCurrentTime(Number(step1PauseTime.toFixed(1)));
            return;
          }
          if (state.currentTime < step3PauseTime && nextTime >= step3PauseTime) {
            setIsPlaying(false);
            setCurrentTime(Number(step3PauseTime.toFixed(1)));
            return;
          }
        }

        const totalDuration = SCENES[SCENES.length - 1].endTime;
        if (nextTime >= totalDuration) {
          if (shouldWaitForSpeech) {
            setCurrentTime(Number((totalDuration - 0.1).toFixed(1)));
            return;
          }
          setIsPlaying(false);
          setCurrentTime(totalDuration);
          if (timerRef.current) clearInterval(timerRef.current);
        } else {
          setCurrentTime(Number(nextTime.toFixed(1)));
        }
      }, 100);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying]);

  // Handle unmute / lock bypass
  const handleStartTutorial = (mode: PlaybackMode = 'autoplay') => {
    setPlaybackMode(mode);
    setIsUnmuted(true);
    setAudioPromptShown(false);
    audio.init();
    audio.resume();
    audio.setAccent(accent);
    audio.setVoiceTone(voiceTone);
    audio.setVoiceRate(voiceRate);
    audio.startBackgroundMusic();
    audio.setMusicVolume(musicVol);
    
    // Reset to start and play
    setCurrentTime(0);
    setActiveScene(SCENES[0]);
    setIsPlaying(true);
    speakScene(SCENES[0], accent, voiceRate, voiceTone);
  };

  const handleToneChange = (newTone: VoiceTone) => {
    audio.playTapSound();
    setVoiceTone(newTone);
    setVoiceError(null);
    audio.setVoiceTone(newTone);
    if (!audioPromptShown && isUnmuted) {
      audio.resume();
      speakScene(activeScene, accent, voiceRate, newTone);
    }
  };

  const handleTestVoice = () => {
    audio.init();
    audio.resume();
    audio.setAccent(accent);
    audio.setVoiceTone(voiceTone);
    audio.setVoiceRate(voiceRate);
    setVoiceError(null);
    if (!isUnmuted) {
      setIsUnmuted(true);
      audio.setMusicVolume(musicVol);
      audio.startBackgroundMusic();
    }
    if (audioPromptShown) {
      setAudioPromptShown(false);
    }
    speakScene(activeScene, accent, voiceRate, voiceTone);
  };

  const handleSwitchToDeviceVoiceNow = () => {
    audio.init();
    audio.resume();
    setVoiceTone('browser-male');
    setVoiceError(null);
    audio.setVoiceTone('browser-male');
    audio.setAccent(accent);
    audio.setVoiceRate(voiceRate);
    if (!isUnmuted) {
      setIsUnmuted(true);
      audio.setMusicVolume(musicVol);
      audio.startBackgroundMusic();
    }
    speakScene(activeScene, accent, voiceRate, 'browser-male');
  };

  const handleAccentChange = (newAccent: VoiceAccent) => {
    audio.playTapSound();
    setAccent(newAccent);
    audio.setAccent(newAccent);
    if (!audioPromptShown && isUnmuted) {
      audio.resume();
      speakScene(activeScene, newAccent, voiceRate, voiceTone);
    }
  };

  const handleRateChange = (newRate: number) => {
    audio.playTapSound();
    setVoiceRate(newRate);
    audio.setVoiceRate(newRate);
    // If Callirrhoe audio is currently playing, setVoiceRate adjusts playbackRate seamlessly
    // without needing a new TTS request; for browser speech synthesis, restart the line.
    if (!audioPromptShown && isUnmuted && voiceTone === 'browser-male') {
      audio.resume();
      speakScene(activeScene, accent, newRate, voiceTone);
    }
  };

  const togglePlayPause = () => {
    if (audioPromptShown) {
      handleStartTutorial();
      return;
    }
    const isNowPlaying = !isPlaying;
    setIsPlaying(isNowPlaying);
    if (isNowPlaying) {
      audio.resume();
      if (isUnmuted) {
        speakScene(activeScene, accent, voiceRate, voiceTone);
      }
    } else {
      waitingForSpeechRef.current = false;
      setIsVoiceLoading(false);
      audio.stopSpeaking();
    }
  };

  const handleSeek = (time: number) => {
    audio.playTapSound();
    waitingForSpeechRef.current = false;
    setCurrentTime(time);
    const scene = SCENES.find(s => time >= s.startTime && time < s.endTime) || SCENES[SCENES.length - 1];
    setActiveScene(scene);
    if (isPlaying && isUnmuted) {
      speakScene(scene, accent, voiceRate);
    }
  };

  const handleRestart = () => {
    audio.playTapSound();
    waitingForSpeechRef.current = false;
    setCurrentTime(0);
    setActiveScene(SCENES[0]);
    setIsPlaying(true);
    if (isUnmuted) {
      speakScene(SCENES[0], accent, voiceRate);
    }
  };

  const handleTapLiveClasses = () => {
    audio.playTapSound();
    if (playbackMode === 'interactive' && currentTime < SCENES[2].startTime) {
      // Advance to Scene 3
      setCurrentTime(SCENES[2].startTime);
      setActiveScene(SCENES[2]);
      setIsPlaying(true);
      if (isUnmuted) {
        speakScene(SCENES[2], accent, voiceRate);
      }
    } else {
      // General jump for demo ease
      handleSeek(SCENES[1].startTime);
    }
  };

  const handleTapJoinClass = () => {
    audio.playTapSound();
    if (playbackMode === 'interactive' && currentTime >= SCENES[2].startTime && currentTime < SCENES[4].startTime) {
      // Advance to Scene 4 Zoom launch
      setCurrentTime(SCENES[3].startTime);
      setActiveScene(SCENES[3]);
      setIsPlaying(true);
      if (isUnmuted) {
        speakScene(SCENES[3], accent, voiceRate);
      }
    } else {
      // General jump
      handleSeek(SCENES[3].startTime);
    }
  };

  const handleLeaveZoom = () => {
    audio.playTapSound();
    handleSeek(0);
  };

  const handleFinishDemo = () => {
    audio.playSuccessChime();
    handleSeek(SCENES[4].startTime);
  };

  const handleModeChange = (mode: PlaybackMode) => {
    audio.playTapSound();
    setPlaybackMode(mode);
    setIsPlaying(true);
  };

  const toggleMute = () => {
    const nextUnmuted = !isUnmuted;
    setIsUnmuted(nextUnmuted);
    if (!nextUnmuted) {
      waitingForSpeechRef.current = false;
      audio.stopSpeaking();
      audio.setMusicVolume(0);
    } else {
      audio.resume();
      audio.setMusicVolume(musicVol);
      audio.startBackgroundMusic();
      if (isPlaying) {
        speakScene(activeScene, accent, voiceRate);
      }
    }
  };

  // Music volume slider adjustment
  const handleMusicVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setMusicVol(vol);
    if (isUnmuted) {
      audio.setMusicVolume(vol);
    }
  };

  const activeText = getSceneText(activeScene, accent, textOverrides);
  const activeLangKey = getTextLangKey(accent);
  const hasCustomTextForScene = Boolean(
    textOverrides[getOverrideKey(activeScene.id, activeLangKey)]
  );

  // Sync open editor draft if the user switches scene or language while editing
  useEffect(() => {
    if (isEditingText) {
      setTextDraft(getSceneText(activeScene, accent, textOverrides));
    }
  }, [activeScene.id, activeLangKey, isEditingText]);

  const persistTextOverrides = (next: SceneTextOverrides) => {
    setTextOverrides(next);
    textOverridesRef.current = next;
    try {
      window.localStorage.setItem(STORAGE_KEY_TEXTS, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors silently
    }
  };

  const handleOpenTextEditor = () => {
    audio.playTapSound();
    setTextDraft(getSceneText(activeScene, accent, textOverrides));
    setIsEditingText(true);
  };

  const handleSaveTextDraft = () => {
    audio.playTapSound();
    const key = getOverrideKey(activeScene.id, activeLangKey);
    const next: SceneTextOverrides = {
      ...textOverrides,
      [key]: {
        name: textDraft.name,
        title: textDraft.title,
        subtitle: textDraft.subtitle ?? '',
        voiceover: textDraft.voiceover,
      },
    };
    persistTextOverrides(next);
    setIsEditingText(false);
    if (!audioPromptShown && isUnmuted) {
      audio.resume();
      speakScene(activeScene, accent, voiceRate, voiceTone, next);
    }
  };

  const handleResetSceneText = () => {
    audio.playTapSound();
    const key = getOverrideKey(activeScene.id, activeLangKey);
    const next = { ...textOverrides };
    delete next[key];
    persistTextOverrides(next);
    const defaultText = getSceneText(activeScene, accent, next);
    setTextDraft(defaultText);
    if (!audioPromptShown && isUnmuted) {
      audio.resume();
      speakScene(activeScene, accent, voiceRate, voiceTone, next);
    }
  };

  const persistCustomScreens = (next: Partial<Record<ScreenKey, CustomScreenConfig>>) => {
    setCustomScreens(next);
    try {
      window.localStorage.setItem(STORAGE_KEY_SCREENS, JSON.stringify(next));
      setScreenNotice(null);
    } catch {
      setScreenNotice('Screen updated for this session, but browser storage is full for saving permanently.');
    }
  };

  const handleUploadScreen = async (key: ScreenKey, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setScreenNotice('Please select a PNG, JPG, or WEBP screenshot image.');
      return;
    }

    try {
      const dataUrl = await compressImageFile(file);
      const meta = SCREEN_META.find((m) => m.key === key)!;
      const existing = customScreens[key];
      const next: Partial<Record<ScreenKey, CustomScreenConfig>> = {
        ...customScreens,
        [key]: {
          dataUrl,
          fit: existing?.fit ?? 'contain',
          hotspot: existing?.hotspot ?? meta.defaultHotspot,
        },
      };
      persistCustomScreens(next);
      // Jump straight to the screen the user just uploaded so they can see it immediately
      if (key === 'home') handleSeek(SCENES[0].startTime);
      if (key === 'live') handleSeek(SCENES[2].startTime);
      if (key === 'zoom') handleSeek(SCENES[4].startTime);
      if (meta.hasHotspot) setEditingHotspotKey(key);
    } catch (err) {
      setScreenNotice(err instanceof Error ? err.message : 'Could not load screenshot.');
    }
  };

  const handleToggleScreenFit = (key: ScreenKey) => {
    const existing = customScreens[key];
    if (!existing) return;
    persistCustomScreens({
      ...customScreens,
      [key]: {
        ...existing,
        fit: existing.fit === 'contain' ? 'cover' : 'contain',
      },
    });
  };

  const getActiveHandPos = (key: ScreenKey): { x: number; y: number } => {
    if (key === 'zoom') return { x: 50, y: 50 };
    const custom = customScreens[key];
    if (custom?.hotspot) return custom.hotspot;
    return builtInHandPositions[key] ?? DEFAULT_HAND_POSITIONS[key];
  };

  const handleDownloadCallirrhoeVideo = async () => {
    if (isExportingVideo) return;
    audio.playTapSound();
    // Stop live playback while exporting so narration never overlaps
    setIsPlaying(false);
    waitingForSpeechRef.current = false;
    audio.stopSpeaking();
    setExportError(null);
    setExportSuccess(null);
    setExportProgress({
      phase: 'audio',
      percent: 2,
      label: 'Preparing Callirrhoe voiceover...',
    });
    setIsExportingVideo(true);

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const exportScenes = SCENES.map((scene) => {
        const text = getSceneText(scene, accent, textOverridesRef.current);
        const screenKey: ScreenKey =
          scene.id <= 2 ? 'home' : scene.id <= 4 ? 'live' : 'zoom';
        return {
          id: scene.id,
          name: text.name,
          title: text.title,
          subtitle: text.subtitle ?? '',
          voiceover: text.voiceover,
          duration: scene.duration,
          screenKey,
          showHand: scene.id === 2 || scene.id === 4,
          handPos: getActiveHandPos(screenKey),
        };
      });

      const result = await exportCallirrhoeVideo({
        scenes: exportScenes,
        accent,
        rate: voiceRate,
        customScreens,
        signal: controller.signal,
        onProgress: (progress) => {
          setExportProgress(progress);
        },
      });

      const sizeMb = (result.sizeBytes / (1024 * 1024)).toFixed(1);
      setExportSuccess(`Downloaded ${result.filename} (${result.durationSec}s • ${sizeMb} MB) with Callirrhoe voice.`);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setExportError('Video download cancelled.');
      } else {
        setExportError(
          err instanceof Error
            ? err.message
            : 'Unable to export video with Callirrhoe voice.'
        );
      }
    } finally {
      exportAbortRef.current = null;
      setIsExportingVideo(false);
    }
  };

  const handleCancelVideoExport = () => {
    exportAbortRef.current?.abort();
  };

  const persistBuiltInHandPositions = (next: Partial<Record<'home' | 'live', { x: number; y: number }>>) => {
    setBuiltInHandPositions(next);
    try {
      window.localStorage.setItem(STORAGE_KEY_HAND_POS, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors silently
    }
  };

  const updateActiveHandPos = (key: ScreenKey, pos: { x: number; y: number }) => {
    if (key === 'zoom') return;
    const existing = customScreens[key];
    if (existing) {
      persistCustomScreens({
        ...customScreens,
        [key]: {
          ...existing,
          hotspot: pos,
        },
      });
    } else {
      persistBuiltInHandPositions({
        ...builtInHandPositions,
        [key]: pos,
      });
    }
  };

  const handleResetHandPos = (key: ScreenKey) => {
    if (key === 'zoom') return;
    updateActiveHandPos(key, DEFAULT_HAND_POSITIONS[key]);
  };

  const handleToggleEditHand = (key: ScreenKey) => {
    if (key === 'zoom') return;
    audio.playTapSound();
    if (editingHotspotKey === key) {
      setEditingHotspotKey(null);
      return;
    }
    setIsPlaying(false);
    waitingForSpeechRef.current = false;
    audio.stopSpeaking();
    const targetScene = key === 'home' ? SCENES[1] : SCENES[3];
    setCurrentTime(targetScene.startTime);
    setActiveScene(targetScene);
    setEditingHotspotKey(key);
  };

  const handleResetScreen = (key: ScreenKey) => {
    const next = { ...customScreens };
    delete next[key];
    if (editingHotspotKey === key) setEditingHotspotKey(null);
    persistCustomScreens(next);
  };

  const activeScreenKey: ScreenKey =
    activeScene.id <= 2 ? 'home' : activeScene.id <= 4 ? 'live' : 'zoom';

  const activeHandPos = getActiveHandPos(activeScreenKey);
  const canPositionHand = activeScreenKey === 'home' || activeScreenKey === 'live';
  const isEditingCurrentHand = canPositionHand && editingHotspotKey === activeScreenKey;
  const shouldShowHand =
    canPositionHand && (activeScene.id === 2 || activeScene.id === 4 || isEditingCurrentHand);

  const updateHandFromPointerEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canPositionHand || !phoneDisplayRef.current) return;
    const rect = phoneDisplayRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const x = Math.round(Math.min(96, Math.max(4, rawX)) * 10) / 10;
    const y = Math.round(Math.min(96, Math.max(4, rawY)) * 10) / 10;
    updateActiveHandPos(activeScreenKey, { x, y });
  };

  const handleDisplayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isEditingCurrentHand) return;
    e.preventDefault();
    isDraggingHandRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    updateHandFromPointerEvent(e);
  };

  const handleDisplayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isEditingCurrentHand || !isDraggingHandRef.current) return;
    e.preventDefault();
    updateHandFromPointerEvent(e);
  };

  const handleDisplayPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingHandRef.current) return;
    isDraggingHandRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  // Keep screen perfectly uncropped by default; apply gentle zoom only when Auto-Zoom is turned on
  const getCameraStyle = () => {
    if (!autoZoomEnabled || customScreens[activeScreenKey] || editingHotspotKey) {
      return {
        transform: 'scale(1)',
        transformOrigin: 'center center',
        transition: 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)',
      };
    }

    const scale = activeScene.id === 2 ? 1.25 : activeScene.id === 4 ? 1.18 : 1.0;
    const origin =
      activeScene.id === 2
        ? '78% 64%'
        : activeScene.id === 4
          ? '50% 54%'
          : 'center center';

    return {
      transform: `scale(${scale})`,
      transformOrigin: origin,
      transition: 'transform 1.1s cubic-bezier(0.25, 1, 0.5, 1), transform-origin 0.9s ease-in-out',
    };
  };

  const totalDuration = SCENES[SCENES.length - 1].endTime;

  return (
    <div className="w-full min-h-screen bg-[#0a0b0d] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans relative overflow-x-hidden">
      
      {/* Decorative vector background */}
      <div className="fixed top-0 left-0 w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-rose-500/10 to-transparent blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-amber-500/10 to-transparent blur-3xl translate-x-1/4 translate-y-1/4 pointer-events-none" />

      {/* Main Flex Wrapper: keeps phone locked at crisp 6-inch proportions */}
      <div className="w-full max-w-6xl flex flex-col lg:flex-row gap-8 lg:gap-10 items-center lg:items-start justify-center z-10">
        
        {/* Left Section: 6-Inch Smartphone Frame + Caption Below */}
        <div className="w-full max-w-[380px] lg:w-[376px] shrink-0 flex flex-col items-center justify-center gap-3.5 lg:sticky lg:top-6">
          
          {/* 6-Inch Smartphone Frame (~19:9 modern Android/iOS proportion, never squeezed narrow) */}
          <div className="relative w-full max-w-[356px] aspect-[9/19] bg-stone-900 rounded-[44px] px-2.5 pt-2 pb-2.5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] border-[4px] border-stone-700/80 flex flex-col">
            
            {/* Slim Top Bezel Speaker Slit (outside inner display) */}
            <div className="h-5 flex items-center justify-center gap-2 shrink-0">
              <div className="w-1.5 h-1.5 rounded-full bg-stone-700" />
              <div className="w-12 h-1 rounded-full bg-stone-800" />
            </div>

            {/* Unobstructed Inner Glass Display (clean white edge-to-edge backing for app screens) */}
            <div
              ref={phoneDisplayRef}
              onPointerDown={handleDisplayPointerDown}
              onPointerMove={handleDisplayPointerMove}
              onPointerUp={handleDisplayPointerUp}
              onPointerCancel={handleDisplayPointerUp}
              className={`flex-1 min-h-0 rounded-[32px] overflow-hidden bg-white relative flex flex-col ${
                isEditingCurrentHand ? 'cursor-crosshair touch-none select-none' : ''
              }`}
            >
              
              {/* Dynamic Camera Box containing Actual Screenshot or Built-in Screen + Unified Hand Pointer */}
              <div 
                className="w-full h-full relative"
                style={getCameraStyle()}
              >
                {activeScreenKey === 'home' ? (
                  customScreens.home ? (
                    <CustomScreenshotScreen
                      config={customScreens.home}
                      label="Home Screen"
                    />
                  ) : (
                    <HomeScreen 
                      onTapLiveClasses={handleTapLiveClasses} 
                      highlighted={activeScene.id === 1 || activeScene.id === 2}
                      showTapCircle={activeScene.id === 2}
                    />
                  )
                ) : activeScreenKey === 'live' ? (
                  customScreens.live ? (
                    <CustomScreenshotScreen
                      config={customScreens.live}
                      label="Live Classes Screen"
                    />
                  ) : (
                    <LiveClassScreen 
                      onTapJoinClass={handleTapJoinClass} 
                      onGoBack={() => handleSeek(0)}
                      highlighted={activeScene.id === 3 || activeScene.id === 4}
                      showTapCircle={activeScene.id === 4}
                    />
                  )
                ) : customScreens.zoom ? (
                  <CustomScreenshotScreen
                    config={customScreens.zoom}
                    label="Live Class / Zoom Screen"
                  />
                ) : (
                  <ZoomScreen 
                    onLeave={handleLeaveZoom} 
                    onFinishTutorial={handleFinishDemo}
                  />
                )}

                {/* Single unified draggable/clickable Human Pointing Hand overlay */}
                {shouldShowHand && (
                  <div
                    className="absolute z-30 pointer-events-none"
                    style={{
                      left: `${activeHandPos.x}%`,
                      top: `${activeHandPos.y}%`,
                    }}
                  >
                    {!isEditingCurrentHand && (
                      <button
                        type="button"
                        aria-label={activeScreenKey === 'home' ? 'Tap Live Classes' : 'Tap Join Class'}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (activeScreenKey === 'home') {
                            handleTapLiveClasses();
                          } else {
                            handleTapJoinClass();
                          }
                        }}
                        className="absolute -left-7 -top-7 w-14 h-14 rounded-full pointer-events-auto cursor-pointer bg-transparent focus:outline-none focus:ring-2 focus:ring-amber-400/70"
                      />
                    )}
                    <TapHandPointer
                      tapping={activeScene.id === 2 || activeScene.id === 4}
                      editing={isEditingCurrentHand}
                    />
                  </div>
                )}
              </div>

              {/* Editing banner at top of phone screen (unzoomed) */}
              {isEditingCurrentHand && (
                <div className="absolute top-2.5 inset-x-2.5 z-40 pointer-events-none flex justify-center">
                  <div className="bg-stone-950/90 backdrop-blur-sm border border-amber-400/70 text-amber-200 px-3 py-1.5 rounded-full text-[10px] font-bold shadow-lg text-center">
                    Click or drag to place the fingertip on the button
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Bezel Spacing */}
            <div className="h-3 shrink-0 flex items-center justify-center">
              <div className="w-16 h-1 rounded-full bg-stone-800/80" />
            </div>
          </div>

          {/* Step Caption Card + Hand Position Control directly BELOW the phone */}
          {(canPositionHand || activeText.name.trim() || activeText.title.trim() || (activeText.subtitle || '').trim()) && (
            <div className={`w-full max-w-[356px] bg-stone-900/90 backdrop-blur-md rounded-2xl px-4 py-3 border border-stone-800 flex flex-col gap-2 shadow-md ${accent === 'hi-IN' ? "font-['Noto_Sans_Devanagari',system-ui,sans-serif]" : ''}`}>
              {(activeText.name.trim() || activeText.title.trim() || (activeText.subtitle || '').trim()) && (
                <div className="flex flex-col space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    {activeText.name.trim() ? (
                      <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider truncate">
                        {activeText.name}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="text-[10px] font-mono text-stone-500 shrink-0">
                      Scene {activeScene.id}/5
                    </span>
                  </div>
                  {activeText.title.trim() && (
                    <p className="text-xs font-bold text-white tracking-tight leading-snug">
                      {activeText.title}
                    </p>
                  )}
                  {(activeText.subtitle || '').trim() && (
                    <p className="text-[11px] text-stone-400 leading-snug">
                      {activeText.subtitle}
                    </p>
                  )}
                </div>
              )}

              {canPositionHand && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-800/80">
                  <div className="min-w-0">
                    {isEditingCurrentHand ? (
                      <span className="text-[10px] font-mono font-semibold text-amber-300">
                        Tip: {activeHandPos.x.toFixed(0)}%, {activeHandPos.y.toFixed(0)}%
                      </span>
                    ) : (
                      <span className="text-[10px] text-stone-400">
                        Pointing hand on {activeScreenKey === 'home' ? 'Home' : 'Live Classes'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isEditingCurrentHand && (
                      <button
                        type="button"
                        onClick={() => handleResetHandPos(activeScreenKey)}
                        className="px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-[10px] font-semibold text-stone-300 transition-colors"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleEditHand(activeScreenKey)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors flex items-center gap-1.5 ${
                        isEditingCurrentHand
                          ? 'bg-amber-500 hover:bg-amber-400 border-amber-400 text-stone-950'
                          : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-100'
                      }`}
                    >
                      <Hand className="w-3.5 h-3.5" />
                      <span>{isEditingCurrentHand ? 'Done' : 'Move Hand'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Section: Narration Box, Screenshots, Voice & Timeline */}
        <div className="w-full flex-1 min-w-0 space-y-5 flex flex-col justify-center">
          
          {/* Branding Block */}
          <div className="space-y-1.5 text-center lg:text-left">
            <span className="px-3 py-1 bg-gradient-to-r from-rose-500/10 to-amber-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold rounded-full uppercase tracking-wider inline-block">
              Interactive Tutorial
            </span>
            <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-stone-200 to-stone-400 tracking-tight">
              SchoolMitra Companion
            </h1>
            <p className="text-sm text-stone-400 max-w-md">
              Learn how to locate, view, and instantly join your digital Zoom classrooms. Toggle between Auto-play or Interactive step mode.
            </p>
          </div>

          {/* Mode Selector Panel */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center space-x-2">
              <Tv className="w-3.5 h-3.5 text-rose-500" />
              <span>Select Demonstration Mode</span>
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleModeChange('autoplay')}
                className={`p-3.5 rounded-xl border flex flex-col items-center justify-center space-y-1.5 transition-all text-center ${
                  playbackMode === 'autoplay'
                    ? 'bg-gradient-to-br from-rose-600 to-amber-600 border-rose-500 text-white shadow-md'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-white hover:bg-stone-950/70'
                }`}
              >
                <TvMinimalPlay className="w-5 h-5" />
                <div>
                  <p className="text-xs font-bold">Autoplay Video</p>
                  <p className="text-[10px] opacity-85 leading-normal">Watch walkthrough naturally</p>
                </div>
              </button>

              <button
                onClick={() => handleModeChange('interactive')}
                className={`p-3.5 rounded-xl border flex flex-col items-center justify-center space-y-1.5 transition-all text-center ${
                  playbackMode === 'interactive'
                    ? 'bg-gradient-to-br from-rose-600 to-amber-600 border-rose-500 text-white shadow-md'
                    : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-white hover:bg-stone-950/70'
                }`}
              >
                <MousePointerClick className="w-5 h-5" />
                <div>
                  <p className="text-xs font-bold">Interactive Sandbox</p>
                  <p className="text-[10px] opacity-85 leading-normal">Tap the screens yourself</p>
                </div>
              </button>
            </div>
          </div>

          {/* Real Screenshots Upload Panel */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center space-x-2">
                <ImagePlus className="w-3.5 h-3.5 text-rose-400" />
                <span>App Screenshots</span>
              </h4>
              <button
                type="button"
                onClick={() => setAutoZoomEnabled((prev) => !prev)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors ${
                  autoZoomEnabled
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                    : 'bg-stone-950/50 border-stone-800 text-stone-400 hover:text-stone-200'
                }`}
              >
                Auto-Zoom: {autoZoomEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SCREEN_META.map((meta) => {
                const saved = customScreens[meta.key];
                const isEditing = editingHotspotKey === meta.key;

                return (
                  <div
                    key={meta.key}
                    className={`rounded-xl border p-2.5 flex flex-col gap-2 transition-colors ${
                      activeScreenKey === meta.key
                        ? 'bg-stone-950/80 border-rose-500/50'
                        : 'bg-stone-950/40 border-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-100 truncate">{meta.label}</p>
                        <p className="text-[10px] text-stone-500">{meta.scenes}</p>
                      </div>
                      {saved && (
                        <button
                          type="button"
                          onClick={() => handleResetScreen(meta.key)}
                          title="Reset to default screen"
                          className="p-1 text-stone-500 hover:text-rose-400 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      ref={(el) => {
                        fileInputRefs.current[meta.key] = el;
                      }}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => void handleUploadScreen(meta.key, e)}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRefs.current[meta.key]?.click()}
                      className="w-full py-1.5 px-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-[11px] font-semibold transition-colors flex items-center justify-center gap-1.5"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-rose-400" />
                      <span>{saved ? 'Replace' : 'Upload'}</span>
                    </button>

                    {saved && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleScreenFit(meta.key)}
                          className="flex-1 py-1 rounded-md bg-stone-900 hover:bg-stone-800 border border-stone-700 text-[10px] font-semibold text-stone-300 transition-colors"
                        >
                          {saved.fit === 'contain' ? 'Fit Whole' : 'Fill Frame'}
                        </button>
                        {meta.hasHotspot && (
                          <button
                            type="button"
                            onClick={() => handleToggleEditHand(meta.key)}
                            className={`flex-1 py-1 rounded-md border text-[10px] font-semibold transition-colors flex items-center justify-center gap-1 ${
                              isEditing
                                ? 'bg-amber-500 border-amber-400 text-stone-950'
                                : 'bg-stone-900 hover:bg-stone-800 border-stone-700 text-stone-300'
                            }`}
                          >
                            <Hand className="w-3 h-3" />
                            <span>{isEditing ? 'Done' : 'Place Hand'}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {screenNotice && (
              <p className="text-[11px] text-amber-300">{screenNotice}</p>
            )}
          </div>

          {/* Voice Tone, Accent & Speed Selector */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center space-x-2">
                <Languages className="w-3.5 h-3.5 text-amber-400" />
                <span>Voice Tone & Accent</span>
              </h4>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] font-mono font-bold text-amber-400">
                  {voiceRate}x speed
                </span>
                <button
                  type="button"
                  onClick={handleTestVoice}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 text-[10px] font-bold transition-colors flex items-center gap-1"
                >
                  <Volume2 className="w-3 h-3" />
                  <span>Test Voice</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {TONE_OPTIONS.map((tone) => (
                <button
                  key={tone.id}
                  onClick={() => handleToneChange(tone.id)}
                  className={`py-2.5 px-3 rounded-xl border flex flex-col items-center justify-center space-y-0.5 transition-all text-center ${
                    voiceTone === tone.id
                      ? 'bg-gradient-to-br from-rose-600/90 to-amber-600/90 border-rose-400/70 text-white shadow-md'
                      : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-white hover:bg-stone-950/70'
                  }`}
                >
                  <span className="text-xs font-bold leading-tight">{tone.label}</span>
                  <span className="text-[10px] opacity-80">{tone.sublabel}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleAccentChange(opt.id)}
                  className={`py-2 px-2 rounded-xl border flex flex-col items-center justify-center space-y-0.5 transition-all text-center ${
                    accent === opt.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-white hover:bg-stone-950/70'
                  }`}
                >
                  <span className={`text-[11px] font-bold leading-tight ${opt.id === 'hi-IN' ? "font-['Noto_Sans_Devanagari',system-ui,sans-serif]" : ''}`}>
                    {opt.label}
                  </span>
                  <span className="text-[9px] opacity-75">{opt.sublabel}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[10px] font-bold text-stone-500 uppercase tracking-widest">
                Voice Speed
              </span>
              <div className="flex items-center gap-1.5">
                {SPEED_OPTIONS.map((rate) => (
                  <button
                    key={rate}
                    onClick={() => handleRateChange(rate)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all ${
                      voiceRate === rate
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-stone-950/40 border-stone-800 text-stone-400 hover:text-white'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Narration voice captions Box with Inline Frontend Text Editor */}
          <div className="bg-[#121316] border border-stone-800 rounded-2xl p-5 shadow-xs flex flex-col gap-3 min-h-[120px] relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-stone-500 font-mono">
                SCENE {activeScene.id} / 5 • {activeLangKey === 'hi' ? 'Hindi Text' : 'English Text'}
              </p>
              <div className="flex items-center gap-2">
                {!isEditingText && (
                  <button
                    type="button"
                    onClick={handleOpenTextEditor}
                    className="flex items-center gap-1 px-2 py-0.5 rounded-md border border-stone-700 bg-stone-900 hover:bg-stone-800 text-[10px] font-bold text-stone-200 transition-colors"
                  >
                    <Pencil className="w-3 h-3 text-amber-400" />
                    <span>Edit Text</span>
                  </button>
                )}
                <div className="flex items-center space-x-1.5 text-[10px] text-rose-400 font-extrabold uppercase tracking-widest bg-rose-950/30 px-2 py-0.5 rounded border border-rose-900/30">
                  <Sparkles className={`w-3 h-3 ${isVoiceLoading ? 'animate-spin' : ''}`} />
                  <span>
                    {isVoiceLoading
                      ? 'Loading Callirrhoe...'
                      : `${voiceTone === 'callirrhoe' ? 'Callirrhoe' : 'Indian Male'} • ${voiceRate}x`}
                  </span>
                </div>
              </div>
            </div>

            {isEditingText ? (
              <div className={`space-y-2.5 ${activeLangKey === 'hi' ? "font-['Noto_Sans_Devanagari',system-ui,sans-serif]" : ''}`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      Step Label
                    </span>
                    <input
                      type="text"
                      value={textDraft.name}
                      onChange={(e) => setTextDraft((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="Leave empty to hide"
                      className="w-full rounded-lg bg-stone-950 border border-stone-700 focus:border-amber-400 focus:outline-none px-2.5 py-1.5 text-xs text-stone-100"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      Title
                    </span>
                    <input
                      type="text"
                      value={textDraft.title}
                      onChange={(e) => setTextDraft((prev) => ({ ...prev, title: e.target.value }))}
                      placeholder="Leave empty to hide"
                      className="w-full rounded-lg bg-stone-950 border border-stone-700 focus:border-amber-400 focus:outline-none px-2.5 py-1.5 text-xs text-stone-100"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Subtitle
                  </span>
                  <input
                    type="text"
                    value={textDraft.subtitle ?? ''}
                    onChange={(e) => setTextDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                    placeholder="Leave empty to hide"
                    className="w-full rounded-lg bg-stone-950 border border-stone-700 focus:border-amber-400 focus:outline-none px-2.5 py-1.5 text-xs text-stone-100"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Voiceover Script (spoken aloud)
                  </span>
                  <textarea
                    rows={3}
                    value={textDraft.voiceover}
                    onChange={(e) => setTextDraft((prev) => ({ ...prev, voiceover: e.target.value }))}
                    placeholder="Leave empty to mute narration for this scene"
                    className="w-full rounded-lg bg-stone-950 border border-stone-700 focus:border-amber-400 focus:outline-none px-2.5 py-1.5 text-xs text-stone-100 resize-y leading-relaxed"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetSceneText}
                    disabled={!hasCustomTextForScene}
                    className="px-2.5 py-1.5 rounded-lg border border-stone-700 bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-[11px] font-semibold text-stone-300 transition-colors"
                  >
                    Reset Default
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingText(false)}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-700 bg-stone-900 hover:bg-stone-800 text-[11px] font-semibold text-stone-300 transition-colors flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveTextDraft}
                      className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 hover:opacity-90 text-[11px] font-bold text-white transition-opacity flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Save Text</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className={`space-y-1.5 ${accent === 'hi-IN' ? "font-['Noto_Sans_Devanagari',system-ui,sans-serif]" : ''}`}>
                {activeText.voiceover.trim() ? (
                  <blockquote className="text-sm font-semibold text-stone-100 tracking-tight leading-relaxed italic">
                    "{activeText.voiceover}"
                  </blockquote>
                ) : (
                  <p className="text-xs text-stone-500 italic">
                    No voiceover text set for this scene. Click Edit Text to add one.
                  </p>
                )}
              </div>
            )}

            {voiceError && (
              <div className="bg-rose-950/40 border border-rose-900/50 px-3 py-2.5 rounded-xl text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span>{voiceError}</span>
                {voiceTone === 'callirrhoe' && (
                  <button
                    type="button"
                    onClick={handleSwitchToDeviceVoiceNow}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] transition-colors"
                  >
                    Use Device Voice Now
                  </button>
                )}
              </div>
            )}

            {/* Prompt informing user to click the simulator button if in interactive sandbox */}
            {playbackMode === 'interactive' && !isPlaying && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 bg-amber-950/30 border border-amber-900/30 px-3.5 py-2 rounded-xl flex items-center justify-between text-xs"
              >
                <div className="flex items-center space-x-2 text-amber-300 font-medium">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  <span>
                    {activeScene.id === 2 ? 'Action Required: Tap "Live Classes" icon in simulator' : 'Action Required: Tap "Join Class" button in simulator'}
                  </span>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-400 animate-pulse" />
              </motion.div>
            )}
          </div>

          {/* Video Timeline & Player Scrub controls */}
          <div className="bg-stone-900/40 border border-stone-800 rounded-2xl p-5 space-y-4 shadow-sm">
            
            {/* Timeline Slider / Progress */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] font-mono text-stone-500">
                <span>{currentTime.toFixed(1)}s</span>
                <span>{totalDuration.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min="0"
                max={totalDuration}
                step="0.1"
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-rose-500 focus:outline-none"
              />
            </div>

            {/* Step badges progress */}
            <div className="flex justify-between gap-1 items-center">
              {SCENES.map((scene) => (
                <button
                  key={scene.id}
                  onClick={() => handleSeek(scene.startTime)}
                  className={`flex-1 py-1.5 text-center text-[10px] font-bold rounded-md border transition-all truncate px-1 ${
                    activeScene.id === scene.id
                      ? 'bg-rose-950/50 border-rose-500/50 text-rose-400'
                      : 'bg-stone-950/20 border-stone-800/60 text-stone-500 hover:text-stone-300'
                  }`}
                >
                  S{scene.id}
                </button>
              ))}
            </div>

            {/* Playback Control bar */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-1">
              
              {/* Play buttons */}
              <div className="flex items-center space-x-3">
                <button
                  onClick={togglePlayPause}
                  className="p-3 bg-gradient-to-br from-rose-500 to-amber-500 hover:opacity-90 active:scale-95 text-white rounded-full shadow-md transition-all flex items-center justify-center"
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current translate-x-0.5" />
                  )}
                </button>

                <button
                  onClick={handleRestart}
                  className="p-2.5 bg-stone-800 hover:bg-stone-700 active:scale-95 text-stone-300 hover:text-white rounded-full transition-colors flex items-center justify-center"
                  title="Replay Video"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Sound mixing panel */}
              <div className="flex items-center space-x-4 bg-stone-950/30 px-3 py-2 rounded-xl border border-stone-800/50 w-full sm:w-auto">
                <div className="flex items-center space-x-2 text-stone-400 hover:text-white transition-colors">
                  <button onClick={toggleMute} className="focus:outline-none">
                    {isUnmuted ? (
                      musicVol > 0 ? (
                        <Volume2 className="w-4 h-4 text-rose-500" />
                      ) : (
                        <Volume1 className="w-4 h-4 text-stone-400" />
                      )
                    ) : (
                      <VolumeX className="w-4 h-4 text-stone-600" />
                    )}
                  </button>
                  <span className="text-xs font-semibold">Sound & Music</span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="0.4"
                  step="0.02"
                  value={musicVol}
                  onChange={handleMusicVolumeChange}
                  disabled={!isUnmuted}
                  className="w-20 h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-rose-500 disabled:opacity-40"
                />
              </div>

            </div>

            {/* Download Video (Callirrhoe Voice Only) */}
            <div className="pt-3 border-t border-stone-800/80 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-stone-100">
                    Export Tutorial Video
                  </p>
                  <p className="text-[11px] text-stone-400">
                    Downloads with Callirrhoe voice only • {accent === 'hi-IN' ? 'Hindi' : accent === 'en-IN' ? 'Indian English' : 'English (US)'} • {voiceRate}x
                  </p>
                </div>

                {isExportingVideo ? (
                  <button
                    type="button"
                    onClick={handleCancelVideoExport}
                    className="shrink-0 px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 font-bold text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Export</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleDownloadCallirrhoeVideo()}
                    className="shrink-0 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:opacity-90 active:scale-[0.98] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Video (Callirrhoe)</span>
                  </button>
                )}
              </div>

              {isExportingVideo && exportProgress && (
                <div className="bg-stone-950/70 border border-stone-800 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-amber-200 font-semibold truncate">
                      {exportProgress.label}
                    </span>
                    <span className="font-mono text-stone-400 shrink-0">
                      {exportProgress.percent}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-200"
                      style={{ width: `${exportProgress.percent}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-stone-500">
                    Keep this tab open until the download starts.
                  </p>
                </div>
              )}

              {exportSuccess && !isExportingVideo && (
                <div className="bg-emerald-950/40 border border-emerald-800/60 px-3 py-2 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{exportSuccess}</span>
                </div>
              )}

              {exportError && !isExportingVideo && (
                <div className="bg-rose-950/40 border border-rose-900/50 px-3 py-2 rounded-xl text-xs text-rose-200">
                  {exportError}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>

      {/* Welcome Audio Bypass Modal on First Interaction */}
      <AnimatePresence>
        {audioPromptShown && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-950/95 z-50 flex items-center justify-center p-6 text-center select-none"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-stone-900 border border-stone-800 p-6 rounded-3xl max-w-md w-full space-y-6 shadow-2xl"
            >
              <div className="w-16 h-16 bg-gradient-to-tr from-rose-500 to-amber-500 rounded-2xl flex items-center justify-center mx-auto shadow-md">
                <span className="text-3xl">🎓</span>
              </div>

              <div className="space-y-2">
                <h2 className="text-xl font-black text-white tracking-tight">
                  Welcome to SchoolMitra Tutorial!
                </h2>
                <p className="text-xs text-stone-400 leading-relaxed max-w-xs mx-auto">
                  Experience a high-fidelity animated demo showing how students join scheduled live classrooms. Enable sound for ambient music and voice narration.
                </p>
              </div>

              <div className="space-y-3 text-left">
                <div>
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest text-center mb-1.5">
                    Voice Tone
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {TONE_OPTIONS.map((tone) => (
                      <button
                        key={tone.id}
                        onClick={() => handleToneChange(tone.id)}
                        className={`py-2 px-2 rounded-xl border text-center transition-all ${
                          voiceTone === tone.id
                            ? 'bg-rose-500/20 border-rose-500 text-white'
                            : 'bg-stone-950/60 border-stone-800 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        <p className="text-xs font-bold leading-tight">{tone.label}</p>
                        <p className="text-[10px] opacity-75">{tone.sublabel}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest text-center mb-1.5">
                    Voice Accent
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {ACCENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => handleAccentChange(opt.id)}
                        className={`py-2 px-1.5 rounded-xl border text-center transition-all ${
                          accent === opt.id
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-stone-950/60 border-stone-800 text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        <p className={`text-[11px] font-bold leading-tight ${opt.id === 'hi-IN' ? "font-['Noto_Sans_Devanagari',system-ui,sans-serif]" : ''}`}>
                          {opt.label}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <button
                  onClick={() => handleStartTutorial('autoplay')}
                  className="w-full py-3 bg-gradient-to-r from-rose-500 to-amber-500 text-white font-bold text-sm rounded-xl hover:opacity-90 active:scale-98 shadow-md transition-all flex items-center justify-center space-x-2"
                >
                  <TvMinimalPlay className="w-4 h-4" />
                  <span>Start with Autoplay Mode</span>
                </button>

                <button
                  onClick={() => handleStartTutorial('interactive')}
                  className="w-full py-3 bg-stone-800 hover:bg-stone-700 text-stone-200 font-bold text-sm rounded-xl active:scale-98 border border-stone-700 transition-all flex items-center justify-center space-x-2"
                >
                  <MousePointerClick className="w-4 h-4 text-rose-400" />
                  <span>Explore in Sandbox Mode</span>
                </button>
              </div>

              <p className="text-[10px] text-stone-500 font-medium">
                Tip: You can change the playback mode anytime during the demonstration.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
