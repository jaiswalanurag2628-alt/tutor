/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type VoiceAccent = 'hi-IN' | 'en-IN' | 'en-US';
export type VoiceTone = 'callirrhoe' | 'browser-male';
export type ScreenKey = 'home' | 'live' | 'zoom';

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

export interface TutorialScene {
  id: number;
  name: string;
  duration: number; // in seconds
  startTime: number; // in seconds
  endTime: number; // in seconds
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
  tapPosition?: { x: number; y: number }; // Percentage coordinate of tap circle
}

export type PlaybackMode = 'autoplay' | 'interactive';
