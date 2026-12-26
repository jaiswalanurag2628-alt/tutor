/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VoiceAccent, VoiceTone } from '../types';

interface SpeakOptions {
  accent?: VoiceAccent;
  rate?: number;
  tone?: VoiceTone;
  onStart?: () => void;
  onEnd?: () => void;
  onLoadingChange?: (loading: boolean) => void;
  onError?: (message: string) => void;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private backgroundMusicNode: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private chordTimer: ReturnType<typeof setTimeout> | null = null;
  private isMusicPlaying = false;
  private musicVolume = 0.15;
  private voiceoverVolume = 1.0;
  private voiceoverEnabled = true;
  private accent: VoiceAccent = 'hi-IN';
  private voiceTone: VoiceTone = 'browser-male';
  private voiceRate = 0.5;
  private isSpeakingNow = false;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private currentAudioEl: HTMLAudioElement | null = null;
  private currentAbortController: AbortController | null = null;
  private speechStartTimer: ReturnType<typeof setTimeout> | null = null;
  private ttsUrlCache = new Map<string, string>();
  private speakRequestId = 0;
  private preferredVoiceURI: string | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.refreshVoices();
      });
    }
  }

  private refreshVoices() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length > 0) {
      this.cachedVoices = voices;
    }
  }

  init() {
    if (this.ctx) return;
    try {
      // @ts-ignore
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    } catch (e) {
      console.error('Failed to initialize AudioContext:', e);
    }
    this.refreshVoices();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMusicVolume(vol: number) {
    this.musicVolume = vol;
    if (this.backgroundMusicNode) {
      this.backgroundMusicNode.gain.setValueAtTime(vol, this.ctx?.currentTime || 0);
    }
  }

  setAccent(accent: VoiceAccent) {
    this.accent = accent;
  }

  getAccent(): VoiceAccent {
    return this.accent;
  }

  setVoiceRate(rate: number) {
    this.voiceRate = Math.max(0.5, Math.min(2.0, rate));
    if (this.currentAudioEl) {
      this.currentAudioEl.playbackRate = this.voiceRate;
    }
  }

  getVoiceRate(): number {
    return this.voiceRate;
  }

  setVoiceTone(tone: VoiceTone) {
    this.voiceTone = tone;
  }

  getVoiceTone(): VoiceTone {
    return this.voiceTone;
  }

  setPreferredVoiceURI(uri: string | null) {
    this.preferredVoiceURI = uri || null;
  }

  getPreferredVoiceURI(): string | null {
    return this.preferredVoiceURI;
  }

  getAvailableVoices(accentFilter?: VoiceAccent): SpeechSynthesisVoice[] {
    this.refreshVoices();
    const all = [...this.cachedVoices];
    const targetPrefix = accentFilter ? accentFilter.slice(0, 2).toLowerCase() : '';
    return all.sort((a, b) => {
      const aMatch = targetPrefix && this.normalizeLang(a.lang).startsWith(targetPrefix) ? 1 : 0;
      const bMatch = targetPrefix && this.normalizeLang(b.lang).startsWith(targetPrefix) ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      const aNat = /natural|neural|online/i.test(a.name) ? 1 : 0;
      const bNat = /natural|neural|online/i.test(b.name) ? 1 : 0;
      if (aNat !== bNat) return bNat - aNat;
      return a.name.localeCompare(b.name);
    });
  }

  isSpeaking(): boolean {
    return this.isSpeakingNow;
  }

  setVoiceoverEnabled(enabled: boolean) {
    this.voiceoverEnabled = enabled;
    if (!enabled) {
      this.stopSpeaking();
    }
  }

  private normalizeLang(lang: string): string {
    return (lang || '').toLowerCase().replace('_', '-');
  }

  private isLikelyFemaleVoice(voice: SpeechSynthesisVoice): boolean {
    const name = (voice.name || '').toLowerCase();
    const femaleKeywords = [
      'female',
      'swara',
      'kalpana',
      'lekha',
      'neerja',
      'heera',
      'veena',
      'kavya',
      'priya',
      'ananya',
      'shruti',
      'aditi',
      'google हिन्दी',
    ];
    return femaleKeywords.some((kw) => name.includes(kw));
  }

  private isLikelyMaleVoice(voice: SpeechSynthesisVoice): boolean {
    const name = (voice.name || '').toLowerCase();
    const maleKeywords = [
      'male',
      'madhur',
      'hemant',
      'prabhat',
      'rishi',
      'ravi',
      'arjun',
      'kunal',
      'vikram',
      'rohan',
      'kabir',
      'aditya',
      'man',
    ];
    return maleKeywords.some((kw) => name.includes(kw));
  }

  private selectVoiceForAccent(accent: VoiceAccent): {
    voice?: SpeechSynthesisVoice;
    isNativeMale: boolean;
  } {
    this.refreshVoices();
    const voices = this.cachedVoices;
    if (!voices.length) return { voice: undefined, isNativeMale: false };

    const scoreMaleIndian = (v: SpeechSynthesisVoice, extraKeywords: string[]) => {
      const name = (v.name || '').toLowerCase();
      let score = 0;

      // Strongly prioritize male Indian voices
      if (this.isLikelyMaleVoice(v)) score += 100;
      if (this.isLikelyFemaleVoice(v)) score -= 60;

      extraKeywords.forEach((kw, idx) => {
        if (name.includes(kw)) score += (extraKeywords.length - idx) * 2;
      });

      if (name.includes('natural') || name.includes('neural')) score += 10;
      if (name.includes('online')) score += 5;
      if (v.localService) score += 1;
      return score;
    };

    if (accent === 'hi-IN') {
      const exactHiIn = voices.filter((v) => this.normalizeLang(v.lang) === 'hi-in');
      const anyHi = exactHiIn.length
        ? exactHiIn
        : voices.filter(
            (v) =>
              this.normalizeLang(v.lang).startsWith('hi') ||
              v.name.toLowerCase().includes('hindi') ||
              v.name.includes('हिन्दी')
          );

      // First look for a true male Hindi voice
      const maleHi = anyHi.filter((v) => this.isLikelyMaleVoice(v));
      if (maleHi.length) {
        const picked = maleHi.sort(
          (a, b) =>
            scoreMaleIndian(b, ['madhur', 'hemant', 'hindi', 'हिन्दी', 'google']) -
            scoreMaleIndian(a, ['madhur', 'hemant', 'hindi', 'हिन्दी', 'google'])
        )[0];
        return { voice: picked, isNativeMale: true };
      }

      // Otherwise pick best Hindi voice and deepen pitch in speak() for a male tone
      if (anyHi.length) {
        const picked = anyHi.sort(
          (a, b) =>
            scoreMaleIndian(b, ['google', 'natural', 'neural', 'हिन्दी', 'hindi']) -
            scoreMaleIndian(a, ['google', 'natural', 'neural', 'हिन्दी', 'hindi'])
        )[0];
        return { voice: picked, isNativeMale: false };
      }

      // Fallback to male Indian English voice if available
      const enInFallback = voices.filter(
        (v) =>
          this.normalizeLang(v.lang) === 'en-in' ||
          v.name.toLowerCase().includes('india')
      );
      if (enInFallback.length) {
        const picked = enInFallback.sort(
          (a, b) =>
            scoreMaleIndian(b, ['prabhat', 'rishi', 'ravi', 'google', 'natural']) -
            scoreMaleIndian(a, ['prabhat', 'rishi', 'ravi', 'google', 'natural'])
        )[0];
        return { voice: picked, isNativeMale: this.isLikelyMaleVoice(picked) };
      }

      return { voice: undefined, isNativeMale: false };
    }

    if (accent === 'en-IN') {
      const enIn = voices.filter(
        (v) =>
          this.normalizeLang(v.lang) === 'en-in' ||
          (this.normalizeLang(v.lang).startsWith('en') &&
            (v.name.toLowerCase().includes('india') ||
              v.name.toLowerCase().includes('prabhat') ||
              v.name.toLowerCase().includes('rishi') ||
              v.name.toLowerCase().includes('ravi') ||
              v.name.toLowerCase().includes('neerja') ||
              v.name.toLowerCase().includes('heera') ||
              v.name.toLowerCase().includes('veena')))
      );
      if (enIn.length) {
        const picked = enIn.sort(
          (a, b) =>
            scoreMaleIndian(b, ['prabhat', 'rishi', 'ravi', 'google', 'natural']) -
            scoreMaleIndian(a, ['prabhat', 'rishi', 'ravi', 'google', 'natural'])
        )[0];
        return { voice: picked, isNativeMale: this.isLikelyMaleVoice(picked) };
      }
      const hiFallback = voices.find((v) => this.normalizeLang(v.lang).startsWith('hi'));
      const chosen = hiFallback || voices.find((v) => this.normalizeLang(v.lang).startsWith('en'));
      return { voice: chosen, isNativeMale: chosen ? this.isLikelyMaleVoice(chosen) : false };
    }

    // en-US default (prefer male voices)
    const enUs = voices.filter((v) => this.normalizeLang(v.lang).startsWith('en-us'));
    const chosen =
      enUs.sort(
        (a, b) =>
          scoreMaleIndian(b, ['guy', 'david', 'mark', 'matthew', 'alex', 'google']) -
          scoreMaleIndian(a, ['guy', 'david', 'mark', 'matthew', 'alex', 'google'])
      )[0] || voices.find((v) => this.normalizeLang(v.lang).startsWith('en'));
    return { voice: chosen, isNativeMale: chosen ? this.isLikelyMaleVoice(chosen) : false };
  }

  // Play a soft, pleasant tap sound effect
  playTapSound() {
    this.init();
    this.resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(150, t + 0.1);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + 0.1);
  }

  // Play a beautiful success chime when live class opens
  playSuccessChime() {
    this.init();
    this.resume();
    if (!this.ctx) return;

    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const delay = idx * 0.08;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);

      gain.gain.setValueAtTime(0, t + delay);
      gain.gain.linearRampToValueAtTime(0.1, t + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx!.destination);

      osc.start(t + delay);
      osc.stop(t + delay + 0.3);
    });
  }

  // Start modern synthesized background music
  startBackgroundMusic() {
    this.init();
    this.resume();
    if (!this.ctx || this.isMusicPlaying) return;

    this.isMusicPlaying = true;
    this.backgroundMusicNode = this.ctx.createGain();
    this.backgroundMusicNode.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    this.backgroundMusicNode.connect(this.ctx.destination);

    // Modern progressive chord loop synthesizer
    // Chord progression: Fmaj7 -> G6 -> Am7 -> Em7 (Warm modern tones)
    const chords = [
      [174.61, 220.00, 261.63, 349.23], // Fmaj7 (F3, A3, C4, F4)
      [196.00, 246.94, 293.66, 392.00], // G6 (G3, B3, D4, G4)
      [220.00, 261.63, 329.63, 440.00], // Am7 (A3, C4, E4, A4)
      [164.81, 196.00, 246.94, 329.63], // Em7 (E3, G3, B3, E4)
    ];

    let chordIdx = 0;
    const playChordLoop = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.backgroundMusicNode) return;

      const t = this.ctx.currentTime;
      const chordNotes = chords[chordIdx];

      chordNotes.forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        // Soft slow attack pads
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.04, t + 1.2); // Slow rise
        gain.gain.setValueAtTime(0.04, t + 3.0);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 4.0); // Slow decay

        osc.connect(gain);
        gain.connect(this.backgroundMusicNode!);

        osc.start(t);
        osc.stop(t + 4.0);
        this.oscs.push(osc);
      });

      // Add a sparkling pluck melody on top occasionally
      if (Math.random() > 0.3) {
        const melodyNotes = [523.25, 587.33, 659.25, 698.46, 783.99, 880.00]; // Pentatonic feel
        const pluckFreq = melodyNotes[Math.floor(Math.random() * melodyNotes.length)];
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pluckFreq, t + 1.0);

        gain.gain.setValueAtTime(0, t + 1.0);
        gain.gain.linearRampToValueAtTime(0.02, t + 1.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);

        osc.connect(gain);
        gain.connect(this.backgroundMusicNode);

        osc.start(t + 1.0);
        osc.stop(t + 1.8);
      }

      chordIdx = (chordIdx + 1) % chords.length;
      
      // Schedule next chord in 4 seconds
      this.chordTimer = setTimeout(playChordLoop, 4000);
    };

    playChordLoop();
  }

  stopBackgroundMusic() {
    this.isMusicPlaying = false;
    if (this.chordTimer) {
      clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
    this.oscs.forEach((osc) => {
      try {
        osc.stop();
      } catch (e) {}
    });
    this.oscs = [];
    if (this.backgroundMusicNode) {
      try {
        this.backgroundMusicNode.disconnect();
      } catch (e) {}
      this.backgroundMusicNode = null;
    }
  }

  private getCallirrhoeStyle(accent: VoiceAccent): string {
    if (accent === 'hi-IN') {
      return 'Warm, clear, easy-going Callirrhoe voice tone speaking natural Indian Hindi';
    }
    if (accent === 'en-IN') {
      return 'Warm, clear, easy-going Callirrhoe voice tone speaking natural Indian English';
    }
    return 'Warm, clear, easy-going Callirrhoe voice tone as a friendly tutorial narrator';
  }

  public async fetchCallirrhoeAudio(
    text: string,
    accent: VoiceAccent,
    signal?: AbortSignal
  ): Promise<{ dataUrl: string; mimeType: string; cached: boolean }> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Text is empty for Callirrhoe voiceover.');
    }
    const style = this.getCallirrhoeStyle(accent);
    const cacheKey = `Callirrhoe::${accent}::${style}::${trimmed}`;
    const existing = this.ttsUrlCache.get(cacheKey);
    if (existing) {
      const mimeMatch = /^data:([^;]+);/.exec(existing);
      return {
        dataUrl: existing,
        mimeType: mimeMatch?.[1] || 'audio/wav',
        cached: true,
      };
    }

    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: trimmed,
        language: accent,
        voice: 'Callirrhoe',
        style,
      }),
      signal,
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload?.audio) {
      const isMissingBackend = response.status === 404 || response.status === 405;
      const message =
        typeof payload?.error === 'string' && payload.error.trim()
          ? payload.error
          : isMissingBackend
            ? 'Callirrhoe voice requires the Node server (with GEMINI_API_KEY). GitHub Pages hosts static files only—use Device Voice for live preview or run the app with npm start.'
            : `Unable to generate Callirrhoe voiceover (HTTP ${response.status}).`;
      throw new Error(message);
    }

    const mimeType = payload.mimeType || 'audio/wav';
    const dataUrl = `data:${mimeType};base64,${payload.audio}`;
    this.ttsUrlCache.set(cacheKey, dataUrl);
    return { dataUrl, mimeType, cached: false };
  }

  private async speakWithCallirrhoe(
    text: string,
    accent: VoiceAccent,
    rate: number,
    requestId: number,
    opts: SpeakOptions
  ) {
    try {
      const style = this.getCallirrhoeStyle(accent);
      const cacheKey = `Callirrhoe::${accent}::${style}::${text.trim()}`;
      const isCached = this.ttsUrlCache.has(cacheKey);
      let dataUrl: string;

      if (!isCached) {
        opts.onLoadingChange?.(true);
        const controller = new AbortController();
        this.currentAbortController = controller;
        const result = await this.fetchCallirrhoeAudio(text, accent, controller.signal);
        if (this.speakRequestId !== requestId) return;
        dataUrl = result.dataUrl;
        opts.onLoadingChange?.(false);
      } else {
        dataUrl = this.ttsUrlCache.get(cacheKey)!;
      }

      if (this.speakRequestId !== requestId) return;

      const el = new Audio(dataUrl);
      el.volume = this.voiceoverVolume;
      el.playbackRate = rate;
      // Preserve natural pitch when slowed down (e.g. 0.5x)
      (el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

      this.currentAudioEl = el;
      this.isSpeakingNow = true;

      el.onplay = () => {
        if (this.speakRequestId === requestId) {
          this.isSpeakingNow = true;
          opts.onStart?.();
        }
      };

      el.onended = () => {
        if (this.speakRequestId === requestId) {
          this.isSpeakingNow = false;
          this.currentAudioEl = null;
          opts.onEnd?.();
        }
      };

      el.onerror = () => {
        if (this.speakRequestId === requestId) {
          this.isSpeakingNow = false;
          this.currentAudioEl = null;
          opts.onError?.('Failed to play the generated Callirrhoe audio.');
          opts.onEnd?.();
        }
      };

      await el.play();
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return;
      }
      if (this.speakRequestId !== requestId) return;
      this.isSpeakingNow = false;
      opts.onLoadingChange?.(false);
      const message =
        err instanceof Error ? err.message : 'Unable to generate Callirrhoe voiceover.';
      opts.onError?.(message);
      opts.onEnd?.();
    }
  }

  public playCustomAudio(dataUrl: string, options?: SpeakOptions) {
    const opts = options || {};
    this.stopSpeaking();
    const requestId = ++this.speakRequestId;

    const activeRate = opts.rate ?? this.voiceRate;
    const el = new Audio(dataUrl);
    el.volume = this.voiceoverVolume;
    el.playbackRate = activeRate;
    (el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

    this.currentAudioEl = el;
    this.isSpeakingNow = true;

    el.onplay = () => {
      if (this.speakRequestId === requestId) {
        this.isSpeakingNow = true;
        opts.onStart?.();
      }
    };

    el.onended = () => {
      if (this.speakRequestId === requestId) {
        this.isSpeakingNow = false;
        this.currentAudioEl = null;
        opts.onEnd?.();
      }
    };

    el.onerror = () => {
      if (this.speakRequestId === requestId) {
        this.isSpeakingNow = false;
        this.currentAudioEl = null;
        opts.onError?.('Unable to play the custom audio clip.');
        opts.onEnd?.();
      }
    };

    void el.play().catch(() => {
      if (this.speakRequestId === requestId) {
        this.isSpeakingNow = false;
        this.currentAudioEl = null;
        opts.onError?.('Browser blocked audio playback. Click Play or Test Voice again.');
        opts.onEnd?.();
      }
    });
  }

  // Speak using either Gemini TTS (Callirrhoe) or local browser SpeechSynthesis (including Natural/Neural voices)
  speak(text: string, optionsOrAccent?: SpeakOptions | VoiceAccent) {
    const opts: SpeakOptions =
      typeof optionsOrAccent === 'string'
        ? { accent: optionsOrAccent }
        : optionsOrAccent || {};

    this.stopSpeaking();
    const requestId = ++this.speakRequestId;

    if (!this.voiceoverEnabled) {
      opts.onStart?.();
      setTimeout(() => {
        if (this.speakRequestId === requestId) opts.onEnd?.();
      }, 3500);
      return;
    }

    const activeAccent = opts.accent || this.accent;
    const activeRate = opts.rate ?? this.voiceRate;
    const activeTone = opts.tone || this.voiceTone;

    if (activeTone === 'callirrhoe') {
      void this.speakWithCallirrhoe(text, activeAccent, activeRate, requestId, opts);
      return;
    }

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      this.isSpeakingNow = false;
      opts.onError?.('Browser speech synthesis is not available.');
      opts.onEnd?.();
      return;
    }

    this.isSpeakingNow = true;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = activeAccent;
    utterance.volume = this.voiceoverVolume;
    utterance.rate = activeRate;

    this.refreshVoices();
    const explicitVoice = this.preferredVoiceURI
      ? this.cachedVoices.find((v) => v.voiceURI === this.preferredVoiceURI)
      : undefined;

    if (explicitVoice) {
      utterance.voice = explicitVoice;
      utterance.pitch = 1.0;
    } else {
      const { voice, isNativeMale } = this.selectVoiceForAccent(activeAccent);
      if (voice) {
        utterance.voice = voice;
      }
      // Apply warm, deeper Indian male tone pitch
      if (activeAccent === 'hi-IN' || activeAccent === 'en-IN') {
        utterance.pitch = isNativeMale ? 0.9 : 0.75;
      } else {
        utterance.pitch = isNativeMale ? 0.95 : 0.8;
      }
    }

    let finished = false;
    const finishOnce = () => {
      if (finished || this.speakRequestId !== requestId) return;
      finished = true;
      if (this.currentUtterance === utterance) {
        this.isSpeakingNow = false;
      }
      opts.onEnd?.();
    };

    utterance.onstart = () => {
      if (this.speakRequestId === requestId) {
        this.isSpeakingNow = true;
        opts.onStart?.();
      }
    };

    utterance.onend = () => {
      finishOnce();
    };

    utterance.onerror = (e) => {
      console.warn('SpeechSynthesis error:', e);
      finishOnce();
    };

    this.currentUtterance = utterance;
    // Brief delay + resume() fixes Chrome/Edge silently dropping speech right after cancel()
    this.speechStartTimer = setTimeout(() => {
      if (this.speakRequestId !== requestId) return;
      try {
        window.speechSynthesis.resume();
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('SpeechSynthesis failed to start:', err);
        opts.onError?.('Unable to play device voice in this browser.');
        finishOnce();
      }
    }, 60);
  }

  stopSpeaking() {
    this.speakRequestId++;
    this.isSpeakingNow = false;

    if (this.speechStartTimer) {
      clearTimeout(this.speechStartTimer);
      this.speechStartTimer = null;
    }

    if (this.currentAbortController) {
      this.currentAbortController.abort();
      this.currentAbortController = null;
    }

    if (this.currentAudioEl) {
      try {
        this.currentAudioEl.pause();
        this.currentAudioEl.currentTime = 0;
      } catch (e) {}
      this.currentAudioEl = null;
    }

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }
}

export const audio = new AudioEngine();
