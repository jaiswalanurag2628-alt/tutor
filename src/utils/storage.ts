/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ManualProject, ManualStep, VoiceAccent } from '../types';
import { createStarterSchoolMitraManual, createStarterWebManual, makeId } from '../data/defaultManuals';

const STORAGE_KEY_MANUALS = 'manualcraft_projects_v1';
const STORAGE_KEY_ACTIVE_ID = 'manualcraft_active_id_v1';
const STORAGE_KEY_THEME = 'manualcraft_theme_v1';

function ensureManualShape(raw: ManualProject): ManualProject {
  return {
    ...raw,
    platform: raw.platform === 'web' ? 'web' : 'mobile',
    websiteUrl: raw.websiteUrl,
    steps: Array.isArray(raw.steps) && raw.steps.length > 0 ? raw.steps : createStarterSchoolMitraManual().steps,
  };
}

export function loadManuals(): ManualProject[] {
  if (typeof window === 'undefined') {
    return [createStarterSchoolMitraManual(), createStarterWebManual()];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_MANUALS);
    if (!raw) {
      return [createStarterSchoolMitraManual(), createStarterWebManual()];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createStarterSchoolMitraManual(), createStarterWebManual()];
    }
    const normalized = (parsed as ManualProject[]).map(ensureManualShape);
    // Add the sample web manual once if the user only had the original mobile starter
    if (!normalized.some((m) => m.platform === 'web')) {
      normalized.push(createStarterWebManual());
    }
    return normalized;
  } catch {
    return [createStarterSchoolMitraManual(), createStarterWebManual()];
  }
}

export function saveManuals(manuals: ManualProject[]): boolean {
  if (typeof window === 'undefined') return true;
  try {
    window.localStorage.setItem(STORAGE_KEY_MANUALS, JSON.stringify(manuals));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveManualId(fallbackId: string): string {
  if (typeof window === 'undefined') return fallbackId;
  return window.localStorage.getItem(STORAGE_KEY_ACTIVE_ID) || fallbackId;
}

export function saveActiveManualId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_ACTIVE_ID, id);
  } catch {
    // Ignore storage error
  }
}

export function loadThemePreference(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(STORAGE_KEY_THEME);
  if (saved === 'dark' || saved === 'light') return saved;
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_THEME, theme);
  } catch {
    // Ignore storage error
  }
}

export function compressImageFile(file: File, maxWidth = 1440): Promise<string> {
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
        resolve(canvas.toDataURL('image/webp', 0.9));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected audio file.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unsupported audio format.'));
      }
    };
    reader.readAsDataURL(file);
  });
}

export function slugifyFilename(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'user-manual'
  );
}

export function downloadManualJson(manual: ManualProject): void {
  const payload = JSON.stringify(manual, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFilename(manual.title)}.manual.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

function normalizeImportedStep(raw: Partial<ManualStep>, idx: number): ManualStep {
  const defaultLocale = {
    label: `Step ${idx + 1}`,
    title: '',
    instruction: '',
    voiceover: '',
    tip: '',
  };
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeId('step'),
    duration: typeof raw.duration === 'number' && raw.duration >= 1 ? raw.duration : 4.5,
    screenType:
      raw.screenType === 'upload' ||
      raw.screenType === 'builtin-home' ||
      raw.screenType === 'builtin-live' ||
      raw.screenType === 'builtin-zoom'
        ? raw.screenType
        : 'upload',
    screenshotDataUrl: typeof raw.screenshotDataUrl === 'string' ? raw.screenshotDataUrl : undefined,
    customAudioDataUrl: typeof raw.customAudioDataUrl === 'string' ? raw.customAudioDataUrl : undefined,
    customAudioName: typeof raw.customAudioName === 'string' ? raw.customAudioName : undefined,
    fit: raw.fit === 'cover' ? 'cover' : 'contain',
    showHand: Boolean(raw.showHand),
    handPos: {
      x: typeof raw.handPos?.x === 'number' ? Math.min(96, Math.max(4, raw.handPos.x)) : 50,
      y: typeof raw.handPos?.y === 'number' ? Math.min(96, Math.max(4, raw.handPos.y)) : 55,
    },
    en: {
      label: typeof raw.en?.label === 'string' ? raw.en.label : defaultLocale.label,
      title: typeof raw.en?.title === 'string' ? raw.en.title : '',
      instruction: typeof raw.en?.instruction === 'string' ? raw.en.instruction : '',
      voiceover: typeof raw.en?.voiceover === 'string' ? raw.en.voiceover : '',
      tip: typeof raw.en?.tip === 'string' ? raw.en.tip : '',
    },
    hi: {
      label: typeof raw.hi?.label === 'string' ? raw.hi.label : defaultLocale.label,
      title: typeof raw.hi?.title === 'string' ? raw.hi.title : '',
      instruction: typeof raw.hi?.instruction === 'string' ? raw.hi.instruction : '',
      voiceover: typeof raw.hi?.voiceover === 'string' ? raw.hi.voiceover : '',
      tip: typeof raw.hi?.tip === 'string' ? raw.hi.tip : '',
    },
  };
}

export async function parseImportedManualFile(file: File): Promise<ManualProject> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<ManualProject>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
    throw new Error('This file is not a valid user manual JSON export.');
  }

  return {
    id: makeId('manual'),
    title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Imported Manual',
    description: typeof parsed.description === 'string' ? parsed.description : '',
    author: typeof parsed.author === 'string' ? parsed.author : '',
    platform: parsed.platform === 'web' ? 'web' : 'mobile',
    websiteUrl: typeof parsed.websiteUrl === 'string' ? parsed.websiteUrl : undefined,
    defaultAccent:
      parsed.defaultAccent === 'hi-IN' || parsed.defaultAccent === 'en-IN' || parsed.defaultAccent === 'en-US'
        ? parsed.defaultAccent
        : 'hi-IN',
    defaultRate: typeof parsed.defaultRate === 'number' ? parsed.defaultRate : 0.5,
    updatedAt: new Date().toISOString(),
    steps: parsed.steps.map((s, i) => normalizeImportedStep(s, i)),
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadPrintableHtmlManual(manual: ManualProject, accent: VoiceAccent): void {
  const isHindi = accent === 'hi-IN';
  const isWeb = manual.platform === 'web';
  const langKey = isHindi ? 'hi' : 'en';
  const dateLabel = new Date(manual.updatedAt || Date.now()).toLocaleDateString(
    isHindi ? 'hi-IN' : 'en-US',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  const stepsHtml = manual.steps
    .map((step, index) => {
      const t = step[langKey];
      const safeLabel = escapeHtml(t.label || `Step ${index + 1}`);
      const safeTitle = escapeHtml(t.title || `Step ${index + 1}`);
      const safeInstruction = escapeHtml(t.instruction || '');
      const safeVoiceover = escapeHtml(t.voiceover || '');
      const safeTip = escapeHtml(t.tip || '');

      const hasSafeImage =
        step.screenshotDataUrl &&
        (step.screenshotDataUrl.startsWith('data:image/') ||
          step.screenshotDataUrl.startsWith('https://') ||
          step.screenshotDataUrl.startsWith('http://'));

      const mediaHtml = hasSafeImage
        ? `
          <div class="shot-wrap ${isWeb ? 'is-web' : 'is-mobile'}">
            ${isWeb ? `<div class="browser-bar"><span></span><span></span><span></span><small>${escapeHtml(manual.websiteUrl || 'app.example.com')}</small></div>` : ''}
            <div class="shot-inner">
              <img src="${step.screenshotDataUrl}" alt="${safeTitle}" />
              ${
                step.showHand
                  ? `<div class="marker" style="left:${step.handPos.x}%;top:${step.handPos.y}%;" title="Action target">${index + 1}</div>`
                  : ''
              }
            </div>
          </div>`
        : `<div class="shot-placeholder ${isWeb ? 'is-web' : 'is-mobile'}">${
            step.screenType === 'builtin-home'
              ? 'Home Screen'
              : step.screenType === 'builtin-live'
                ? 'Live Classes Screen'
                : step.screenType === 'builtin-zoom'
                  ? 'Live Class / Zoom Screen'
                  : isWeb
                    ? 'No desktop screenshot uploaded'
                    : 'No mobile screenshot uploaded'
          }</div>`;

      return `
        <article class="step-card ${isWeb ? 'web-layout' : 'mobile-layout'}">
          <div class="step-media">${mediaHtml}</div>
          <div class="step-body">
            <div class="step-kicker">${index + 1}. ${safeLabel}</div>
            <h2>${safeTitle}</h2>
            ${safeInstruction ? `<p class="instruction">${safeInstruction}</p>` : ''}
            ${
              safeVoiceover && safeVoiceover !== safeInstruction
                ? `<div class="note"><span class="note-title">Narration</span><p>${safeVoiceover}</p></div>`
                : ''
            }
            ${
              safeTip
                ? `<div class="tip"><span class="tip-title">Tip</span><p>${safeTip}</p></div>`
                : ''
            }
          </div>
        </article>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="${isHindi ? 'hi' : 'en'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(manual.title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 20px;
      background: #f8fafc;
      color: #0f172a;
      font-family: "Plus Jakarta Sans", "Noto Sans Devanagari", system-ui, sans-serif;
      line-height: 1.6;
    }
    .page { max-width: 960px; margin: 0 auto; }
    header {
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 24px;
      margin-bottom: 32px;
    }
    h1 { margin: 0 0 8px; font-size: 32px; line-height: 1.2; font-weight: 800; letter-spacing: -0.02em; }
    .desc { margin: 0 0 12px; color: #475569; font-size: 16px; }
    .meta { color: #64748b; font-size: 13px; }
    .step-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 24px;
      margin-bottom: 22px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .step-card.mobile-layout { display: grid; grid-template-columns: 240px 1fr; gap: 28px; }
    .step-card.web-layout { display: flex; flex-direction: column; gap: 20px; }
    .shot-wrap {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      overflow: hidden;
      background: #ffffff;
    }
    .shot-wrap.is-mobile .shot-inner { position: relative; aspect-ratio: 9 / 19; }
    .shot-wrap.is-web .shot-inner { position: relative; aspect-ratio: 16 / 10; }
    .browser-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 12px;
      background: #f1f5f9;
      border-bottom: 1px solid #e2e8f0;
    }
    .browser-bar span { width: 9px; height: 9px; border-radius: 999px; background: #cbd5e1; }
    .browser-bar small { margin-left: 8px; font-size: 11px; color: #64748b; font-family: ui-monospace, monospace; }
    .shot-inner img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .shot-placeholder {
      border: 1px dashed #cbd5e1;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      color: #64748b;
      font-size: 13px;
      padding: 16px;
      background: #f8fafc;
    }
    .shot-placeholder.is-mobile { aspect-ratio: 9 / 19; }
    .shot-placeholder.is-web { aspect-ratio: 16 / 10; }
    .marker {
      position: absolute;
      transform: translate(-50%, -50%);
      width: 28px;
      height: 28px;
      border-radius: 999px;
      background: #2563eb;
      color: #fff;
      font-size: 13px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid #ffffff;
      box-shadow: 0 4px 10px rgba(37, 99, 235, 0.35);
    }
    .step-kicker { font-size: 13px; font-weight: 600; color: #2563eb; margin-bottom: 6px; }
    h2 { margin: 0 0 10px; font-size: 21px; line-height: 1.3; font-weight: 700; }
    .instruction { margin: 0 0 16px; font-size: 15px; color: #334155; }
    .note, .tip {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 10px;
      padding: 12px 14px;
      margin-top: 10px;
      font-size: 14px;
    }
    .tip { border-color: #bfdbfe; background: #eff6ff; }
    .note-title, .tip-title { display: block; font-weight: 700; font-size: 12px; color: #475569; margin-bottom: 4px; }
    .tip-title { color: #1d4ed8; }
    .note p, .tip p { margin: 0; color: #334155; }
    footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid #e2e8f0;
      color: #64748b;
      font-size: 12px;
      text-align: center;
    }
    @media (max-width: 680px) {
      .step-card.mobile-layout { grid-template-columns: 1fr; }
      .shot-wrap.is-mobile, .shot-placeholder.is-mobile { max-width: 240px; margin: 0 auto; }
    }
    @media print {
      body { background: #fff; padding: 0; }
      .step-card { border-color: #cbd5e1; }
    }
  </style>
</head>
<body>
  <main class="page">
    <header>
      <h1>${escapeHtml(manual.title)}</h1>
      ${manual.description ? `<p class="desc">${escapeHtml(manual.description)}</p>` : ''}
      <div class="meta">
        ${isWeb ? 'Web Guide' : 'Mobile Guide'} · ${manual.author ? `${escapeHtml(manual.author)} · ` : ''}${manual.steps.length} ${manual.steps.length === 1 ? 'Step' : 'Steps'} · Updated ${escapeHtml(dateLabel)}
      </div>
    </header>
    ${stepsHtml}
    <footer>${escapeHtml(manual.title)}${manual.author ? ` · ${escapeHtml(manual.author)}` : ''}</footer>
  </main>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugifyFilename(manual.title)}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}
