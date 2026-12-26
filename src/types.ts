/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type VoiceAccent = 'hi-IN' | 'en-IN' | 'en-US';
export type VoiceTone = 'callirrhoe' | 'browser-male';
export type ScreenKey = 'home' | 'live' | 'zoom';
export type PlaybackMode = 'autoplay' | 'interactive';
export type WorkspaceView = 'build' | 'play' | 'guide' | 'export';
export type StepScreenType = 'upload' | 'builtin-home' | 'builtin-live' | 'builtin-zoom';
export type ManualPlatform = 'mobile' | 'web';
export type ExportVoiceSource = 'callirrhoe' | 'custom-audio';

export interface CustomScreenConfig {
  dataUrl: string;
  fit: 'contain' | 'cover';
  hotspot: {
    x: number; // 0-100 percentage
    y: number; // 0-100 percentage
  };
}

export interface LocalizedSceneText {
  name: string;
  title: string;
  subtitle?: string;
  voiceover: string;
}

export interface StepLocaleText {
  label: string;
  title: string;
  instruction: string;
  voiceover: string;
  tip: string;
}

export interface ManualStep {
  id: string;
  duration: number; // fallback seconds when voiceover is empty
  screenType: StepScreenType;
  screenshotDataUrl?: string;
  customAudioDataUrl?: string;
  customAudioName?: string;
  fit: 'contain' | 'cover';
  showHand: boolean;
  handPos: {
    x: number; // 0-100 percentage
    y: number; // 0-100 percentage
  };
  en: StepLocaleText;
  hi: StepLocaleText;
}

export interface ManualProject {
  id: string;
  title: string;
  description: string;
  author: string;
  platform: ManualPlatform;
  websiteUrl?: string;
  defaultAccent: VoiceAccent;
  defaultRate: number;
  updatedAt: string;
  steps: ManualStep[];
}

export interface TutorialScene {
  id: number;
  name: string;
  duration: number;
  startTime: number;
  endTime: number;
  title: string;
  subtitle?: string;
  voiceover: string;
  hi: LocalizedSceneText;
  camera: {
    scale: number;
    x: number;
    y: number;
  };
  highlightElement?: 'live-classes-icon' | 'join-class-btn' | 'class-card' | 'none';
  showTapCircle?: boolean;
  tapPosition?: { x: number; y: number };
}
