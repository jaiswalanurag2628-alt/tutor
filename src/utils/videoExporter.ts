/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExportVoiceSource, ManualPlatform, StepScreenType, VoiceAccent } from '../types';
import { audio } from './audio';

export interface ExportSceneInput {
  id: number;
  name: string;
  title: string;
  subtitle: string;
  voiceover: string;
  duration: number;
  screenType: StepScreenType;
  screenshotDataUrl?: string;
  customAudioDataUrl?: string;
  fit: 'contain' | 'cover';
  showHand: boolean;
  handPos: { x: number; y: number };
}

export interface ExportProgress {
  phase: 'audio' | 'recording' | 'finalizing';
  percent: number;
  label: string;
}

export interface ExportVideoOptions {
  scenes: ExportSceneInput[];
  accent: VoiceAccent;
  rate: number;
  platform?: ManualPlatform;
  websiteUrl?: string;
  voiceSource?: ExportVoiceSource;
  filenamePrefix?: string;
  onProgress?: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}

export interface ExportVideoResult {
  filename: string;
  durationSec: number;
  mimeType: string;
  sizeBytes: number;
}

const CANVAS_W = 720;
const CANVAS_H = 1280;
const FRAME_RATE = 30;
const HAND_SILHOUETTE_PATH =
  'M22 6C24.8 6 27 8.2 27 11V28.5C28.4 27.6 30 27.4 31.6 27.9C33.4 28.4 34.7 29.8 35.1 31.4C36.6 30.6 38.4 30.5 40 31.2C41.8 32 42.9 33.6 43.1 35.3C44.5 34.7 46.2 34.8 47.6 35.7C49.3 36.8 50.2 38.7 50.1 40.9L49.4 51.8C49 56.5 45.6 60.4 41.2 61.6L38.2 62.4C31.7 64.1 24.8 61.4 21.1 55.8L12.7 43C11.1 40.6 11.7 37.3 14 35.7C16.2 34.2 19.2 34.6 20.9 36.7L22 38V11C22 8.2 19.2 6 22 6Z';

const FONT_STACK_LATIN = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const FONT_STACK_HINDI = '"Noto Sans Devanagari", system-ui, -apple-system, sans-serif';

function pickSupportedMimeType(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: { mimeType: string; ext: 'mp4' | 'webm' }[] = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];

  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Your browser does not support video recording. Please try Chrome, Edge, or Safari.');
  }

  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }

  return { mimeType: '', ext: 'webm' };
}

function dataUrlToBlob(dataUrl: string, fallbackMime = 'audio/wav'): Blob {
  const [header, b64] = dataUrl.split(',');
  const mimeMatch = /data:([^;]+);base64/.exec(header || '');
  const mime = mimeMatch?.[1] || fallbackMime;
  const binary = atob(b64 || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load screenshot image for video export.'));
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = truncateToWidth(ctx, `${lines[maxLines - 1]}…`, maxWidth);
          return lines;
        }
      }
      current = word;
    }
  }
  if (current) {
    lines.push(truncateToWidth(ctx, current, maxWidth));
  }
  return lines.slice(0, maxLines);
}

function truncateToWidth(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

function drawCustomImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  fit: 'contain' | 'cover',
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, w, h);

  const imgRatio = img.width / Math.max(1, img.height);
  const boxRatio = w / Math.max(1, h);

  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;

  if (fit === 'contain') {
    if (imgRatio > boxRatio) {
      dw = w;
      dh = w / imgRatio;
      dy = y + (h - dh) / 2;
    } else {
      dh = h;
      dw = h * imgRatio;
      dx = x + (w - dw) / 2;
    }
  } else {
    if (imgRatio > boxRatio) {
      dh = h;
      dw = h * imgRatio;
      dx = x + (w - dw) / 2;
    } else {
      dw = w;
      dh = w / imgRatio;
      dy = y + (h - dh) / 2;
    }
  }

  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawPhoneStatusBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, bg: string) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, 34);
  ctx.fillStyle = '#44403c';
  ctx.font = `600 13px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('5:18', x + 22, y + 18);

  ctx.textAlign = 'right';
  ctx.font = `700 11px ${FONT_STACK_LATIN}`;
  ctx.fillText('VoLTE  15%', x + w - 22, y + 18);
}

function drawBuiltInHomeScreen(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  highlighted: boolean,
  elapsedSec: number
) {
  ctx.fillStyle = '#fbf8f6';
  ctx.fillRect(x, y, w, h);
  drawPhoneStatusBar(ctx, x, y, w, '#fbf8f6');

  const pad = 16;
  const headerY = y + 42;
  const headerH = 196;
  const headerGrad = ctx.createLinearGradient(x + pad, headerY, x + w - pad, headerY + headerH);
  headerGrad.addColorStop(0, '#fb7185');
  headerGrad.addColorStop(0.55, '#f43f5e');
  headerGrad.addColorStop(1, '#f59e0b');
  drawRoundedRect(ctx, x + pad, headerY, w - pad * 2, headerH, 20);
  ctx.fillStyle = headerGrad;
  ctx.fill();

  // Subtle decorative circle inside header
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(x + w - 34, headerY + headerH - 18, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffe4e6';
  ctx.font = `500 13px ${FONT_STACK_LATIN}`;
  ctx.fillText('Welcome', x + pad + 18, headerY + 18);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 20px ${FONT_STACK_LATIN}`;
  ctx.fillText('EKTA MADAN', x + pad + 18, headerY + 36);

  // Avatar circle
  ctx.beginPath();
  ctx.arc(x + w - pad - 34, headerY + 38, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 13px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EM', x + w - pad - 34, headerY + 39);

  // Story telling inner card
  const promoY = headerY + 78;
  const promoH = 98;
  drawRoundedRect(ctx, x + pad + 14, promoY, w - pad * 2 - 28, promoH, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1c1917';
  ctx.font = `700 15px ${FONT_STACK_LATIN}`;
  ctx.fillText('Story Telling', x + pad + 30, promoY + 16);
  ctx.fillStyle = '#78716c';
  ctx.font = `500 12px ${FONT_STACK_LATIN}`;
  ctx.fillText('Coming Soon', x + pad + 30, promoY + 38);

  drawRoundedRect(ctx, x + pad + 30, promoY + 60, 102, 24, 12);
  ctx.fillStyle = '#f5f5f4';
  ctx.fill();
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#a8a29e';
  ctx.font = `700 10px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JOIN SESSION', x + pad + 81, promoY + 72);

  drawRoundedRect(ctx, x + w - pad - 90, promoY + 14, 62, 68, 10);
  ctx.fillStyle = '#fff1f2';
  ctx.fill();
  ctx.font = `30px ${FONT_STACK_LATIN}`;
  ctx.fillText('📚', x + w - pad - 59, promoY + 49);

  // 3x4 Grid
  const gridItems = [
    { name: 'Library', emoji: '📖', color: '#7c3aed' },
    { name: 'Lesson Plan', emoji: '📅', color: '#f43f5e' },
    { name: 'Book', emoji: '📕', color: '#475569' },
    { name: 'Documents', emoji: '📁', color: '#3b82f6' },
    { name: 'Homework', emoji: '📝', color: '#f59e0b' },
    { name: 'Classwork', emoji: '✅', color: '#10b981' },
    { name: 'Marks Entry', emoji: '🏆', color: '#9333ea' },
    { name: 'Assessment', emoji: '📋', color: '#f97316' },
    { name: 'Live Classes', emoji: '▶️', color: '#e11d48', isLive: true },
    { name: 'Virtual PTM', emoji: '🎥', color: '#6366f1' },
    { name: 'Hobby Classes', emoji: '🎨', color: '#d946ef' },
    { name: 'E-Doc', emoji: '✒️', color: '#06b6d4' },
  ];

  const cols = 3;
  const gap = 12;
  const gridTop = headerY + headerH + 20;
  const gridAreaW = w - pad * 2;
  const tileW = (gridAreaW - gap * (cols - 1)) / cols;
  const tileH = 104;

  gridItems.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const tx = x + pad + col * (tileW + gap);
    const ty = gridTop + row * (tileH + gap);

    drawRoundedRect(ctx, tx, ty, tileW, tileH, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = item.isLive && highlighted ? 3 : 1;
    ctx.strokeStyle =
      item.isLive && highlighted
        ? `rgba(244, 63, 94, ${0.7 + 0.3 * Math.sin(elapsedSec * 5)})`
        : '#f5f5f4';
    ctx.stroke();

    drawRoundedRect(ctx, tx + tileW / 2 - 22, ty + 18, 44, 44, 12);
    ctx.fillStyle = '#fff2f1';
    ctx.fill();

    ctx.font = `22px ${FONT_STACK_LATIN}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.emoji, tx + tileW / 2, ty + 41);

    ctx.fillStyle = '#44403c';
    ctx.font = `600 11px ${FONT_STACK_LATIN}`;
    ctx.fillText(item.name, tx + tileW / 2, ty + 78);

    if (item.isLive) {
      ctx.fillStyle = '#f43f5e';
      ctx.font = `800 8px ${FONT_STACK_LATIN}`;
      ctx.textAlign = 'right';
      ctx.fillText('LIVE', tx + tileW - 8, ty + tileH - 9);
    }
  });

  // Bottom navigation bar
  const navH = 58;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y + h - navH, w, navH);
  ctx.fillStyle = '#f5f5f4';
  ctx.fillRect(x, y + h - navH, w, 1);

  const navLabels = ['My School', 'Home', 'Century Skills'];
  const navIcons = ['🎓', '🏠', '✨'];
  navLabels.forEach((lbl, i) => {
    const cx = x + (w / 3) * i + w / 6;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `18px ${FONT_STACK_LATIN}`;
    ctx.fillText(navIcons[i], cx, y + h - navH + 22);
    ctx.font = `600 10px ${FONT_STACK_LATIN}`;
    ctx.fillStyle = i === 1 ? '#f43f5e' : '#a8a29e';
    ctx.fillText(lbl, cx, y + h - navH + 44);
  });
}

function drawBuiltInLiveClassScreen(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  highlighted: boolean,
  elapsedSec: number
) {
  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(x, y, w, h);
  drawPhoneStatusBar(ctx, x, y, w, '#ffffff');

  // App bar
  const barY = y + 34;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, barY, w, 52);
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(x, barY + 51, w, 1);
  ctx.fillStyle = '#292524';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `700 18px ${FONT_STACK_LATIN}`;
  ctx.fillText('←   Live Classes', x + 20, barY + 26);

  const pad = 18;
  // Stat card 1
  const c1Y = barY + 68;
  drawRoundedRect(ctx, x + pad, c1Y, w - pad * 2, 66, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillStyle = '#fb7185';
  drawRoundedRect(ctx, x + pad, c1Y, 6, 66, 4);
  ctx.fill();
  drawRoundedRect(ctx, x + pad + 18, c1Y + 13, 40, 40, 10);
  ctx.fillStyle = '#fff1f2';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `20px ${FONT_STACK_LATIN}`;
  ctx.fillText('🪑', x + pad + 38, c1Y + 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f43f5e';
  ctx.font = `800 18px ${FONT_STACK_LATIN}`;
  ctx.fillText('1', x + pad + 72, c1Y + 34);
  ctx.fillStyle = '#44403c';
  ctx.font = `600 14px ${FONT_STACK_LATIN}`;
  ctx.fillText('Live Class Missed', x + pad + 90, c1Y + 34);

  // Stat card 2
  const c2Y = c1Y + 80;
  drawRoundedRect(ctx, x + pad, c2Y, w - pad * 2, 66, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  drawRoundedRect(ctx, x + pad, c2Y, 6, 66, 4);
  ctx.fill();
  drawRoundedRect(ctx, x + pad + 18, c2Y + 13, 40, 40, 10);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `20px ${FONT_STACK_LATIN}`;
  ctx.fillText('💻', x + pad + 38, c2Y + 34);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#44403c';
  ctx.font = `600 14px ${FONT_STACK_LATIN}`;
  ctx.fillText('No Live Class Attended Yet', x + pad + 72, c2Y + 34);

  // Today Live Class heading
  const sectionY = c2Y + 90;
  ctx.fillStyle = '#1c1917';
  ctx.font = `800 19px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'left';
  ctx.fillText('Today Live Class', x + pad, sectionY);

  // Blue class card
  const cardY = sectionY + 24;
  const cardH = 200;
  drawRoundedRect(ctx, x + pad, cardY, w - pad * 2, cardH, 18);
  ctx.fillStyle = '#6b8fac';
  ctx.fill();

  drawRoundedRect(ctx, x + pad + 18, cardY + 20, 96, 24, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 12px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'center';
  ctx.fillText('Class - VI-A', x + pad + 66, cardY + 33);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 18px ${FONT_STACK_LATIN}`;
  ctx.fillText('SUBJECT - ENGLISH', x + pad + 18, cardY + 64);

  ctx.fillStyle = '#dbeafe';
  ctx.font = `500 13px ${FONT_STACK_LATIN}`;
  ctx.fillText('Time - 17:10-18:10', x + pad + 18, cardY + 89);
  ctx.fillText('Teacher - EKTA MADAN', x + pad + 18, cardY + 109);

  // Join Class button
  const btnX = x + pad + 18;
  const btnY = cardY + 136;
  const btnW = w - pad * 2 - 36;
  const btnH = 44;
  drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 10);
  ctx.fillStyle = '#5cede5';
  ctx.fill();
  ctx.lineWidth = highlighted ? 3 : 1;
  ctx.strokeStyle = highlighted
    ? `rgba(253, 224, 71, ${0.75 + 0.25 * Math.sin(elapsedSec * 6)})`
    : '#4ddbd3';
  ctx.stroke();

  ctx.fillStyle = '#1c1917';
  ctx.font = `700 15px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Join Class', btnX + btnW / 2, btnY + btnH / 2 + 1);

  // Upcoming Live Class
  const upY = cardY + cardH + 34;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#292524';
  ctx.font = `700 16px ${FONT_STACK_LATIN}`;
  ctx.fillText('Upcoming Live Class', x + pad, upY);

  drawRoundedRect(ctx, x + pad, upY + 18, w - pad * 2, 68, 12);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#44403c';
  ctx.font = `700 12px ${FONT_STACK_LATIN}`;
  ctx.fillText('ENGLISH - EKTA MADAN', x + pad + 16, upY + 42);
  ctx.fillStyle = '#a8a29e';
  ctx.font = `500 11px ${FONT_STACK_LATIN}`;
  ctx.fillText('2026-07-19 • Time : 17:10-18:10', x + pad + 16, upY + 62);

  // Pagination
  const pgY = upY + 122;
  drawRoundedRect(ctx, x + w / 2 - 118, pgY, 82, 32, 8);
  ctx.fillStyle = '#4285f4';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 12px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'center';
  ctx.fillText('Previous', x + w / 2 - 77, pgY + 17);

  ctx.fillStyle = '#57534e';
  ctx.fillText('1 / 1', x + w / 2, pgY + 17);

  drawRoundedRect(ctx, x + w / 2 + 36, pgY, 82, 32, 8);
  ctx.fillStyle = '#e7e5e4';
  ctx.fill();
  ctx.fillStyle = '#a8a29e';
  ctx.fillText('Next', x + w / 2 + 77, pgY + 17);

  // Home indicator
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y + h - 30, w, 30);
  drawRoundedRect(ctx, x + w / 2 - 56, y + h - 14, 112, 5, 3);
  ctx.fillStyle = '#d6d3d1';
  ctx.fill();
}

function drawBuiltInZoomScreen(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  elapsedSec: number,
  sceneDurationSec: number
) {
  ctx.fillStyle = '#0e0f12';
  ctx.fillRect(x, y, w, h);

  // Top toolbar
  ctx.fillStyle = '#16181c';
  ctx.fillRect(x, y, w, 62);
  ctx.fillStyle = '#34d399';
  ctx.font = `600 11px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('● ZOOM • Live', x + 16, y + 32);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 13px ${FONT_STACK_LATIN}`;
  ctx.textAlign = 'center';
  ctx.fillText('ENGLISH CLASS', x + w / 2, y + 25);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 10px ${FONT_STACK_LATIN}`;
  ctx.fillText('Teacher: EKTA MADAN', x + w / 2, y + 43);

  drawRoundedRect(ctx, x + w - 72, y + 18, 56, 26, 6);
  ctx.fillStyle = '#e11d48';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 11px ${FONT_STACK_LATIN}`;
  ctx.fillText('Leave', x + w - 44, y + 31);

  // Main classroom area
  ctx.fillStyle = '#1e232b';
  ctx.fillRect(x, y + 62, w, h - 134);

  // Chalkboard
  const bx = x + 24;
  const by = y + 210;
  const bw = w - 48;
  const bh = 210;
  drawRoundedRect(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = '#064e3b';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#92400e';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = `700 11px ${FONT_STACK_LATIN}`;
  ctx.fillText('★ SchoolMitra Live Classroom ★', bx + bw / 2, by + 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 16px ${FONT_STACK_LATIN}`;
  ctx.fillText('Topic: Present Continuous Tense', bx + bw / 2, by + 70);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a7f3d0';
  ctx.font = `500 11px monospace`;
  ctx.fillText('1. Subject + is/am/are + V1 + ing', bx + 22, by + 114);
  ctx.fillText('2. We are learning on SchoolMitra.', bx + 22, by + 142);
  ctx.fillStyle = '#6ee7b7';
  ctx.font = `500 10px monospace`;
  ctx.fillText('Attendance: 28', bx + 22, by + 180);

  // Teacher & Student PiP tiles
  const pipY = y + h - 220;
  drawRoundedRect(ctx, x + 20, pipY, 96, 128, 12);
  ctx.fillStyle = '#0c4a6e';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#334155';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `36px ${FONT_STACK_LATIN}`;
  ctx.fillText('👩‍🏫', x + 68, pipY + 54);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 20, pipY + 100, 96, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 10px ${FONT_STACK_LATIN}`;
  ctx.fillText('Mrs. Ekta Madan', x + 68, pipY + 114);

  drawRoundedRect(ctx, x + w - 116, pipY, 96, 128, 12);
  ctx.fillStyle = '#451a03';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.stroke();
  ctx.font = `36px ${FONT_STACK_LATIN}`;
  ctx.fillText('🧑‍🎓', x + w - 68, pipY + 54);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + w - 116, pipY + 100, 96, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 10px ${FONT_STACK_LATIN}`;
  ctx.fillText('You (Class VI)', x + w - 68, pipY + 114);

  // Bottom controls
  ctx.fillStyle = '#16181c';
  ctx.fillRect(x, y + h - 72, w, 72);
  const actions = ['Muted', 'Video On', 'Share', 'Participants', 'More'];
  const icons = ['🔇', '📹', '⬆️', '👥', '⋯'];
  actions.forEach((lbl, i) => {
    const cx = x + (w / actions.length) * i + w / (actions.length * 2);
    ctx.textAlign = 'center';
    ctx.font = `18px ${FONT_STACK_LATIN}`;
    ctx.fillText(icons[i], cx, y + h - 44);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `500 10px ${FONT_STACK_LATIN}`;
    ctx.fillText(lbl, cx, y + h - 20);
  });

  // Celebration overlay in second half of Scene 5
  const showCelebration = elapsedSec >= Math.min(2.0, sceneDurationSec * 0.4);
  if (showCelebration) {
    const alpha = Math.min(1, (elapsedSec - Math.min(2.0, sceneDurationSec * 0.4)) / 0.45);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(12, 10, 9, 0.94)';
    ctx.fillRect(x, y, w, h);

    const iconGrad = ctx.createLinearGradient(x + w / 2 - 44, y + 250, x + w / 2 + 44, y + 338);
    iconGrad.addColorStop(0, '#f43f5e');
    iconGrad.addColorStop(1, '#f59e0b');
    drawRoundedRect(ctx, x + w / 2 - 44, y + 250, 88, 88, 22);
    ctx.fillStyle = iconGrad;
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `40px ${FONT_STACK_LATIN}`;
    ctx.fillText('🎓', x + w / 2, y + 296);

    const titleGrad = ctx.createLinearGradient(x + 70, y + 380, x + w - 70, y + 380);
    titleGrad.addColorStop(0, '#fb7185');
    titleGrad.addColorStop(0.5, '#fbbf24');
    titleGrad.addColorStop(1, '#2dd4bf');
    ctx.fillStyle = titleGrad;
    ctx.font = `900 32px ${FONT_STACK_LATIN}`;
    ctx.fillText('Happy Learning!', x + w / 2, y + 384);

    ctx.fillStyle = '#d6d3d1';
    ctx.font = `500 14px ${FONT_STACK_LATIN}`;
    ctx.fillText("You've mastered joining your", x + w / 2, y + 428);
    ctx.fillText('SchoolMitra live class.', x + w / 2, y + 448);

    drawRoundedRect(ctx, x + 44, y + 492, w - 88, 92, 16);
    ctx.fillStyle = '#1c1917';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#292524';
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.font = `700 13px ${FONT_STACK_LATIN}`;
    ctx.fillText('✓  SchoolMitra Live Class Connected!', x + w / 2, y + 522);
    ctx.fillStyle = '#a8a29e';
    ctx.font = `500 11px ${FONT_STACK_LATIN}`;
    ctx.fillText('Join future live classes anytime from', x + w / 2, y + 548);
    ctx.fillText('the Live Classes schedule board.', x + w / 2, y + 566);

    ctx.restore();
  }
}

function drawHandPointer(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  elapsedSec: number
) {
  // Subtle contact pulse under fingertip
  const cycle = (elapsedSec % 1.1) / 1.1;
  const ringRadius = 6 + cycle * 26;
  const ringAlpha = Math.max(0, (1 - cycle) * 0.9);
  ctx.save();
  ctx.beginPath();
  ctx.arc(tipX, tipY, ringRadius, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,255,255,${ringAlpha * 0.28})`;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = `rgba(255,255,255,${ringAlpha})`;
  ctx.stroke();
  ctx.restore();

  // Gentle tap motion anchored at fingertip
  const tapOffset = Math.sin(cycle * Math.PI) * 9;
  const scale = 1 - Math.sin(cycle * Math.PI) * 0.06;

  ctx.save();
  ctx.translate(tipX, tipY + tapOffset);
  ctx.scale(scale * 1.12, scale * 1.12);
  ctx.translate(-22, -6);

  ctx.shadowColor = 'rgba(0,0,0,0.48)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;

  const skinGrad = ctx.createLinearGradient(16, 6, 50, 62);
  skinGrad.addColorStop(0, '#FBD7B8');
  skinGrad.addColorStop(0.55, '#F0BC94');
  skinGrad.addColorStop(1, '#DEA075');

  const handPath = new Path2D(HAND_SILHOUETTE_PATH);
  ctx.fillStyle = skinGrad;
  ctx.fill(handPath);

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#8C583A';
  ctx.stroke(handPath);

  // Fingernail highlight
  ctx.fillStyle = 'rgba(255,239,226,0.88)';
  ctx.beginPath();
  ctx.ellipse(22, 11.4, 2.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Curled finger separators
  ctx.strokeStyle = '#B67953';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(27.2, 29.5);
  ctx.lineTo(27.2, 39);
  ctx.moveTo(35, 31.8);
  ctx.lineTo(35, 41);
  ctx.moveTo(43, 35.6);
  ctx.lineTo(43, 43.5);
  ctx.stroke();

  // Wrist cuff
  ctx.save();
  ctx.translate(21.5, 60);
  ctx.rotate((-12 * Math.PI) / 180);
  const cuffGrad = ctx.createLinearGradient(0, 0, 24, 10);
  cuffGrad.addColorStop(0, '#3B82F6');
  cuffGrad.addColorStop(1, '#1D4ED8');
  drawRoundedRect(ctx, 0, 0, 24, 10, 4);
  ctx.fillStyle = cuffGrad;
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#1E3A8A';
  ctx.stroke();
  drawRoundedRect(ctx, 2, -1.5, 20, 3, 1.5);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawBlankScreenPlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  stepLabel: string,
  fontStack: string
) {
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  drawRoundedRect(ctx, x + 28, y + 60, w - 56, h - 120, 20);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 18px ${fontStack}`;
  ctx.fillText(stepLabel || 'App Screen', x + w / 2, y + h / 2 - 14);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 13px ${fontStack}`;
  ctx.fillText('Upload a screenshot in Build mode', x + w / 2, y + h / 2 + 16);
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  scene: ExportSceneInput,
  sceneIndex: number,
  totalScenes: number,
  sceneElapsedSec: number,
  sceneDurationSec: number,
  overallProgress: number,
  accent: VoiceAccent,
  loadedImages: (HTMLImageElement | null)[]
) {
  const fontStack = accent === 'hi-IN' ? FONT_STACK_HINDI : FONT_STACK_LATIN;

  // Studio background
  ctx.fillStyle = '#0a0b0e';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const glow1 = ctx.createRadialGradient(120, 140, 20, 120, 140, 420);
  glow1.addColorStop(0, 'rgba(244, 63, 94, 0.22)');
  glow1.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const glow2 = ctx.createRadialGradient(620, 1140, 20, 620, 1140, 440);
  glow2.addColorStop(0, 'rgba(245, 158, 11, 0.20)');
  glow2.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Top Header Text
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  if (scene.name.trim()) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 17px ${fontStack}`;
    ctx.fillText(scene.name.trim().toUpperCase(), CANVAS_W / 2, 42);
  }

  let nextY = scene.name.trim() ? 70 : 48;
  if (scene.title.trim()) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 30px ${fontStack}`;
    const titleLines = wrapTextLines(ctx, scene.title, 620, 2);
    titleLines.forEach((line) => {
      ctx.fillText(line, CANVAS_W / 2, nextY);
      nextY += 38;
    });
  }

  if (scene.subtitle.trim()) {
    ctx.fillStyle = '#a8a29e';
    ctx.font = `500 17px ${fontStack}`;
    const subLines = wrapTextLines(ctx, scene.subtitle, 600, 1);
    subLines.forEach((line) => {
      ctx.fillText(line, CANVAS_W / 2, nextY + 2);
    });
  }

  // Centered 6-inch Smartphone Mockup Frame
  const phoneW = 408;
  const phoneH = 856;
  const phoneX = (CANVAS_W - phoneW) / 2;
  const phoneY = 178;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 20;
  drawRoundedRect(ctx, phoneX, phoneY, phoneW, phoneH, 52);
  ctx.fillStyle = '#1c1917';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, phoneX, phoneY, phoneW, phoneH, 52);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(87, 83, 78, 0.85)';
  ctx.stroke();

  // Top camera dot + speaker slit
  ctx.beginPath();
  ctx.arc(CANVAS_W / 2 - 42, phoneY + 17, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#44403c';
  ctx.fill();
  drawRoundedRect(ctx, CANVAS_W / 2 - 26, phoneY + 14.5, 58, 5, 3);
  ctx.fillStyle = '#292524';
  ctx.fill();

  // Inner Glass Display
  const dispX = phoneX + 13;
  const dispY = phoneY + 32;
  const dispW = phoneW - 26;
  const dispH = phoneH - 56;

  ctx.save();
  drawRoundedRect(ctx, dispX, dispY, dispW, dispH, 36);
  ctx.clip();

  const uploadedImg = loadedImages[sceneIndex];

  if (uploadedImg) {
    drawCustomImage(ctx, uploadedImg, scene.fit, dispX, dispY, dispW, dispH);
  } else if (scene.screenType === 'builtin-home') {
    drawBuiltInHomeScreen(ctx, dispX, dispY, dispW, dispH, scene.showHand, sceneElapsedSec);
  } else if (scene.screenType === 'builtin-live') {
    drawBuiltInLiveClassScreen(ctx, dispX, dispY, dispW, dispH, scene.showHand, sceneElapsedSec);
  } else if (scene.screenType === 'builtin-zoom') {
    drawBuiltInZoomScreen(ctx, dispX, dispY, dispW, dispH, sceneElapsedSec, sceneDurationSec);
  } else {
    drawBlankScreenPlaceholder(ctx, dispX, dispY, dispW, dispH, scene.name, fontStack);
  }

  // Animated Human Pointing Hand right at user's saved fingertip coordinates
  if (scene.showHand) {
    const tipX = dispX + (scene.handPos.x / 100) * dispW;
    const tipY = dispY + (scene.handPos.y / 100) * dispH;
    drawHandPointer(ctx, tipX, tipY, sceneElapsedSec);
  }

  ctx.restore();

  // Bottom bezel home pill
  drawRoundedRect(ctx, CANVAS_W / 2 - 36, phoneY + phoneH - 13, 72, 4, 2);
  ctx.fillStyle = 'rgba(68, 64, 60, 0.85)';
  ctx.fill();

  // Bottom caption card with voiceover script
  const capX = 48;
  const capY = 1066;
  const capW = CANVAS_W - 96;
  const capH = 148;
  drawRoundedRect(ctx, capX, capY, capW, capH, 24);
  ctx.fillStyle = 'rgba(24, 24, 27, 0.88)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(63, 63, 70, 0.8)';
  ctx.stroke();

  if (scene.voiceover.trim()) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5f5f4';
    ctx.font = `600 21px ${fontStack}`;
    const voLines = wrapTextLines(ctx, scene.voiceover, capW - 56, 3);
    const lineH = 31;
    const startY = capY + capH / 2 - ((voLines.length - 1) * lineH) / 2;
    voLines.forEach((line, i) => {
      ctx.fillText(line, CANVAS_W / 2, startY + i * lineH);
    });
  } else {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#a8a29e';
    ctx.font = `500 18px ${fontStack}`;
    ctx.fillText(`Step ${sceneIndex + 1} of ${totalScenes}`, CANVAS_W / 2, capY + capH / 2);
  }

  // Bottom progress bar
  const barX = 64;
  const barY = 1236;
  const barW = CANVAS_W - 128;
  const barH = 8;
  drawRoundedRect(ctx, barX, barY, barW, barH, 4);
  ctx.fillStyle = '#27272a';
  ctx.fill();

  const fillW = Math.max(barH, barW * Math.min(1, Math.max(0, overallProgress)));
  const barGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  barGrad.addColorStop(0, '#f43f5e');
  barGrad.addColorStop(1, '#f59e0b');
  drawRoundedRect(ctx, barX, barY, fillW, barH, 4);
  ctx.fillStyle = barGrad;
  ctx.fill();
}

function drawWebFrame(
  ctx: CanvasRenderingContext2D,
  scene: ExportSceneInput,
  sceneIndex: number,
  totalScenes: number,
  sceneElapsedSec: number,
  sceneDurationSec: number,
  overallProgress: number,
  accent: VoiceAccent,
  loadedImages: (HTMLImageElement | null)[],
  websiteUrl: string
) {
  const W = 1280;
  const H = 720;
  const fontStack = accent === 'hi-IN' ? FONT_STACK_HINDI : FONT_STACK_LATIN;

  ctx.fillStyle = '#0b1120';
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(200, 120, 40, 200, 120, 560);
  glow.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
  glow.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Left-aligned header strip
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (scene.name.trim()) {
    ctx.fillStyle = '#60a5fa';
    ctx.font = `700 15px ${fontStack}`;
    ctx.fillText(scene.name.trim(), 56, 22);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 24px ${fontStack}`;
  const headerTitle = scene.title.trim() || `Step ${sceneIndex + 1}`;
  ctx.fillText(truncateToWidth(ctx, headerTitle, 900), 56, 44);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 14px monospace`;
  ctx.fillText(`${sceneIndex + 1} / ${totalScenes}`, W - 56, 48);

  // Centered Desktop Browser Frame
  const bx = 56;
  const by = 86;
  const bw = W - 112;
  const bh = 520;
  const barH = 34;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, bx, by, bw, bh, 16);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, bx, by, bw, bh, 16);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(100,116,139,0.5)';
  ctx.stroke();

  // Browser chrome dots + address pill
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, bx + 1, by + 1, bw - 2, barH, 15);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.fillRect(bx + 1, by + 18, bw - 2, 18);

  ['#f87171', '#fbbf24', '#34d399'].forEach((c, idx) => {
    ctx.beginPath();
    ctx.arc(bx + 20 + idx * 16, by + 17, 5, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });

  drawRoundedRect(ctx, bx + 84, by + 7, 360, 20, 6);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `500 11px monospace`;
  ctx.fillText(truncateToWidth(ctx, websiteUrl || 'app.yourwebsite.com', 336), bx + 96, by + 17.5);

  // Inner viewport
  const vx = bx + 2;
  const vy = by + barH;
  const vw = bw - 4;
  const vh = bh - barH - 2;

  ctx.save();
  drawRoundedRect(ctx, vx, vy, vw, vh, 12);
  ctx.clip();

  const uploadedImg = loadedImages[sceneIndex];
  if (uploadedImg) {
    drawCustomImage(ctx, uploadedImg, scene.fit, vx, vy, vw, vh);
  } else if (scene.screenType === 'builtin-home') {
    drawBuiltInHomeScreen(ctx, vx, vy, vw, vh, scene.showHand, sceneElapsedSec);
  } else if (scene.screenType === 'builtin-live') {
    drawBuiltInLiveClassScreen(ctx, vx, vy, vw, vh, scene.showHand, sceneElapsedSec);
  } else if (scene.screenType === 'builtin-zoom') {
    drawBuiltInZoomScreen(ctx, vx, vy, vw, vh, sceneElapsedSec, sceneDurationSec);
  } else {
    drawBlankScreenPlaceholder(ctx, vx, vy, vw, vh, scene.name || `Step ${sceneIndex + 1}`, fontStack);
  }

  if (scene.showHand) {
    const tipX = vx + (scene.handPos.x / 100) * vw;
    const tipY = vy + (scene.handPos.y / 100) * vh;
    drawHandPointer(ctx, tipX, tipY, sceneElapsedSec);
  }

  ctx.restore();

  // Bottom caption bar
  const capX = 56;
  const capY = 622;
  const capW = W - 112;
  const capH = 68;
  drawRoundedRect(ctx, capX, capY, capW, capH, 14);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(51,65,85,0.9)';
  ctx.stroke();

  const captionText = scene.voiceover.trim() || scene.subtitle.trim() || `Step ${sceneIndex + 1} of ${totalScenes}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = `600 18px ${fontStack}`;
  const capLines = wrapTextLines(ctx, captionText, capW - 48, 2);
  const lineH = 24;
  const startY = capY + capH / 2 - ((capLines.length - 1) * lineH) / 2;
  capLines.forEach((line, i) => ctx.fillText(line, W / 2, startY + i * lineH));

  // Progress line at bottom
  const barX = 56;
  const barY = 700;
  const barW = W - 112;
  drawRoundedRect(ctx, barX, barY, barW, 6, 3);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  drawRoundedRect(ctx, barX, barY, Math.max(6, barW * Math.min(1, Math.max(0, overallProgress))), 6, 3);
  ctx.fillStyle = '#3b82f6';
  ctx.fill();
}

export async function exportCallirrhoeVideo(options: ExportVideoOptions): Promise<ExportVideoResult> {
  const {
    scenes,
    accent,
    rate,
    platform = 'mobile',
    websiteUrl = 'app.yourwebsite.com',
    voiceSource = 'callirrhoe',
    filenamePrefix = 'user-manual',
    onProgress,
    signal,
  } = options;
  const isWeb = platform === 'web';
  const canvasW = isWeb ? 1280 : CANVAS_W;
  const canvasH = isWeb ? 720 : CANVAS_H;

  if (!scenes.length) {
    throw new Error('Add at least one step before exporting video.');
  }

  const checkAborted = () => {
    if (signal?.aborted) {
      throw new DOMException('Video export cancelled.', 'AbortError');
    }
  };

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  checkAborted();

  // 1. Preload per-step uploaded screenshots
  const loadedImages: (HTMLImageElement | null)[] = [];
  for (let i = 0; i < scenes.length; i++) {
    const src = scenes[i].screenshotDataUrl;
    if (src) {
      loadedImages.push(await loadImage(src));
      checkAborted();
    } else {
      loadedImages.push(null);
    }
  }

  // 2. Collect voiceover audio for every step (Callirrhoe TTS OR user's custom recorded/uploaded audio)
  const sceneAudioData: (Blob | null)[] = [];
  const totalScenes = scenes.length;
  for (let i = 0; i < totalScenes; i++) {
    const scene = scenes[i];
    checkAborted();

    if (voiceSource === 'custom-audio') {
      if (!scene.customAudioDataUrl) {
        sceneAudioData.push(null);
      } else {
        sceneAudioData.push(dataUrlToBlob(scene.customAudioDataUrl, 'audio/webm'));
      }
      onProgress?.({
        phase: 'audio',
        percent: Math.round(((i + 1) / totalScenes) * 40),
        label: scene.customAudioDataUrl
          ? `Loaded custom audio for Step ${i + 1} of ${totalScenes}`
          : `Step ${i + 1} has no custom audio (silent hold)`,
      });
      continue;
    }

    onProgress?.({
      phase: 'audio',
      percent: Math.round(((i + 0.1) / totalScenes) * 40),
      label: `Generating Callirrhoe voice for Step ${i + 1} of ${totalScenes}...`,
    });

    if (!scene.voiceover.trim()) {
      sceneAudioData.push(null);
      continue;
    }

    const result = await audio.fetchCallirrhoeAudio(scene.voiceover, accent, signal);
    sceneAudioData.push(dataUrlToBlob(result.dataUrl, result.mimeType));
    onProgress?.({
      phase: 'audio',
      percent: Math.round(((i + 1) / totalScenes) * 40),
      label: result.cached
        ? `Loaded cached Callirrhoe voice (${i + 1}/${totalScenes})`
        : `Ready Callirrhoe voice (${i + 1}/${totalScenes})`,
    });
  }

  checkAborted();

  // 3. Setup Canvas, Web Audio mixer & MediaRecorder
  const { mimeType: targetMime, ext } = pickSupportedMimeType();
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create video canvas.');
  }

  // @ts-ignore
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx: AudioContext = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const mediaDest = audioCtx.createMediaStreamDestination();
  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 1.0;
  masterGain.connect(mediaDest);

  // Measure decoded clip durations so progress bar and fallback timers are exact
  const sceneDurationsSec: number[] = [];
  const tempUrls: string[] = [];

  try {
    for (let i = 0; i < totalScenes; i++) {
      const blob = sceneAudioData[i];
      if (!blob) {
        sceneDurationsSec.push(Math.max(1.8, scenes[i].duration));
        continue;
      }
      const arrBuf = await blob.arrayBuffer();
      const decoded = await audioCtx.decodeAudioData(arrBuf.slice(0));
      const spokenDuration = decoded.duration / Math.max(0.5, rate);
      sceneDurationsSec.push(Math.max(1.5, spokenDuration + 0.35));
    }

    const totalDurationSec = sceneDurationsSec.reduce((sum, d) => sum + d, 0);

    // Draw initial frame before starting recorder so frame 0 is never black
    if (isWeb) {
      drawWebFrame(ctx, scenes[0], 0, totalScenes, 0, sceneDurationsSec[0], 0, accent, loadedImages, websiteUrl);
    } else {
      drawFrame(ctx, scenes[0], 0, totalScenes, 0, sceneDurationsSec[0], 0, accent, loadedImages);
    }

    const canvasStream = canvas.captureStream(FRAME_RATE);
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...mediaDest.stream.getAudioTracks(),
    ]);

    const recorderOptions: MediaRecorderOptions = targetMime
      ? { mimeType: targetMime, videoBitsPerSecond: 3_500_000, audioBitsPerSecond: 128_000 }
      : { videoBitsPerSecond: 3_500_000, audioBitsPerSecond: 128_000 };

    const recorder = new MediaRecorder(combinedStream, recorderOptions);
    const chunks: BlobPart[] = [];

    const recorderStopped = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };
      recorder.onerror = () => {
        reject(new Error('Video recording encountered an error.'));
      };
      recorder.onstop = () => {
        const finalType = recorder.mimeType || targetMime || `video/${ext}`;
        resolve(new Blob(chunks, { type: finalType }));
      };
    });

    recorder.start(250);

    // 4. Play and record every scene sequentially with pitch-preserved Callirrhoe voice
    let elapsedTotalBeforeScene = 0;

    for (let i = 0; i < totalScenes; i++) {
      checkAborted();
      const scene = scenes[i];
      const blob = sceneAudioData[i];
      const expectedDurationSec = sceneDurationsSec[i];

      let el: HTMLAudioElement | null = null;
      let sourceNode: MediaElementAudioSourceNode | null = null;
      let audioEnded = !blob;

      if (blob) {
        const url = URL.createObjectURL(blob);
        tempUrls.push(url);
        el = new Audio(url);
        el.volume = 1.0;
        el.playbackRate = rate;
        (el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;

        sourceNode = audioCtx.createMediaElementSource(el);
        sourceNode.connect(masterGain);

        el.addEventListener(
          'ended',
          () => {
            audioEnded = true;
          },
          { once: true }
        );
        el.addEventListener(
          'error',
          () => {
            audioEnded = true;
          },
          { once: true }
        );

        await el.play();
      }

      const sceneStartMs = performance.now();
      let leadOutStartMs: number | null = null;

      await new Promise<void>((resolve, reject) => {
        const tick = () => {
          if (signal?.aborted) {
            if (el) {
              el.pause();
            }
            reject(new DOMException('Video export cancelled.', 'AbortError'));
            return;
          }

          const sceneElapsedSec = (performance.now() - sceneStartMs) / 1000;
          const totalElapsedSec = elapsedTotalBeforeScene + Math.min(sceneElapsedSec, expectedDurationSec);
          const overallProgress = totalDurationSec > 0 ? totalElapsedSec / totalDurationSec : 0;

          if (isWeb) {
            drawWebFrame(
              ctx,
              scene,
              i,
              totalScenes,
              sceneElapsedSec,
              expectedDurationSec,
              overallProgress,
              accent,
              loadedImages,
              websiteUrl
            );
          } else {
            drawFrame(
              ctx,
              scene,
              i,
              totalScenes,
              sceneElapsedSec,
              expectedDurationSec,
              overallProgress,
              accent,
              loadedImages
            );
          }

          onProgress?.({
            phase: 'recording',
            percent: Math.min(96, Math.round(40 + overallProgress * 56)),
            label:
              voiceSource === 'custom-audio'
                ? `Recording Step ${i + 1} of ${totalScenes}...`
                : `Recording Step ${i + 1} of ${totalScenes} with Callirrhoe voice...`,
          });

          if (!blob) {
            if (sceneElapsedSec >= expectedDurationSec) {
              resolve();
              return;
            }
          } else {
            if (audioEnded) {
              if (leadOutStartMs === null) leadOutStartMs = performance.now();
              if (performance.now() - leadOutStartMs >= 350) {
                resolve();
                return;
              }
            }
            // Safety ceiling in case browser misses 'ended' event
            if (sceneElapsedSec >= expectedDurationSec + 2.5) {
              el?.pause();
              resolve();
              return;
            }
          }

          requestAnimationFrame(tick);
        };

        requestAnimationFrame(tick);
      });

      if (el) {
        el.pause();
      }
      if (sourceNode) {
        try {
          sourceNode.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }

      elapsedTotalBeforeScene += expectedDurationSec;
    }

    onProgress?.({
      phase: 'finalizing',
      percent: 98,
      label: 'Preparing video download...',
    });

    if (recorder.state !== 'inactive') {
      recorder.stop();
    }

    const finalBlob = await recorderStopped;
    const finalMime = finalBlob.type || targetMime || `video/${ext}`;
    const safePrefix = filenamePrefix
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'user-manual';
    const voiceTag = voiceSource === 'custom-audio' ? 'custom-voice' : 'callirrhoe';
    const filename = `${safePrefix}-${platform}-${voiceTag}-${accent}-${rate}x.${ext}`;

    const downloadUrl = URL.createObjectURL(finalBlob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);

    onProgress?.({
      phase: 'finalizing',
      percent: 100,
      label: `Downloaded ${filename}`,
    });

    return {
      filename,
      durationSec: Math.round(totalDurationSec * 10) / 10,
      mimeType: finalMime,
      sizeBytes: finalBlob.size,
    };
  } finally {
    tempUrls.forEach((u) => URL.revokeObjectURL(u));
    try {
      await audioCtx.close();
    } catch {
      // Ignore close errors
    }
  }
}
