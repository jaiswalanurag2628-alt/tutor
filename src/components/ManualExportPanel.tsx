/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { Download, FileCode, FileDown, FolderInput, Printer, X, Check } from 'lucide-react';
import { ExportVoiceSource, ManualProject, VoiceAccent } from '../types';
import { ExportProgress } from '../utils/videoExporter';
import { downloadManualJson, downloadPrintableHtmlManual } from '../utils/storage';

interface ManualExportPanelProps {
  manual: ManualProject;
  accent: VoiceAccent;
  voiceRate: number;
  voiceSource: ExportVoiceSource;
  onVoiceSourceChange: (source: ExportVoiceSource) => void;
  customAudioCount: number;
  isExportingVideo: boolean;
  exportProgress: ExportProgress | null;
  exportError: string | null;
  exportSuccess: string | null;
  onExportVideo: () => void;
  onCancelVideoExport: () => void;
  onPrintPdf: () => void;
  onImportJsonFile: (file: File) => void;
  importNotice: string | null;
}

const ACCENT_LABEL: Record<VoiceAccent, string> = {
  'hi-IN': 'Indian Hindi',
  'en-IN': 'Indian English',
  'en-US': 'English (US)',
};

export default function ManualExportPanel({
  manual,
  accent,
  voiceRate,
  voiceSource,
  onVoiceSourceChange,
  customAudioCount,
  isExportingVideo,
  exportProgress,
  exportError,
  exportSuccess,
  onExportVideo,
  onCancelVideoExport,
  onPrintPdf,
  onImportJsonFile,
  importNotice,
}: ManualExportPanelProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const isWeb = manual.platform === 'web';
  const resolutionLabel = isWeb ? '1280 × 720 HD landscape' : '720 × 1280 portrait';

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <header className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Export & Share
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
          Download your user manual as a narrated tutorial video, printable HTML/PDF document, or portable JSON project file ready for GitHub.
        </p>
        <div className="pt-1 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-700 dark:text-slate-300">{manual.title}</span>
          <span aria-hidden="true">·</span>
          <span>{isWeb ? 'Web App' : 'Mobile App'}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{manual.steps.length} {manual.steps.length === 1 ? 'step' : 'steps'}</span>
          <span aria-hidden="true">·</span>
          <span>{ACCENT_LABEL[accent]}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{voiceRate}x</span>
        </div>
      </header>

      {/* Primary Video Export Section */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Tutorial Video ({isWeb ? 'Web Landscape' : 'Mobile Portrait'})
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {voiceSource === 'callirrhoe'
                ? `Exports a ${resolutionLabel} video featuring your screenshots, animated pointing hand at your exact coordinates, captions, and narration strictly in Callirrhoe voice at ${voiceRate}x speed.`
                : `Exports a ${resolutionLabel} video using your recorded or uploaded human voice clips (${customAudioCount} of ${manual.steps.length} steps have audio). Works 100% free with no quota, including on GitHub Pages.`}
            </p>
          </div>

          {isExportingVideo ? (
            <button
              type="button"
              onClick={onCancelVideoExport}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Cancel Export</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onExportVideo}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Video</span>
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Video voice source
          </span>
          <div className="grid grid-cols-2 sm:inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 gap-0.5">
            <button
              type="button"
              disabled={isExportingVideo}
              onClick={() => onVoiceSourceChange('callirrhoe')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                voiceSource === 'callirrhoe'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Callirrhoe (Gemini HD)
            </button>
            <button
              type="button"
              disabled={isExportingVideo}
              onClick={() => onVoiceSourceChange('custom-audio')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                voiceSource === 'custom-audio'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              My Audio ({customAudioCount}/{manual.steps.length})
            </button>
          </div>
        </div>

        {isExportingVideo && exportProgress && (
          <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200 truncate">
                {exportProgress.label}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {exportProgress.percent}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-200"
                style={{ width: `${exportProgress.percent}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Keep this tab open until the download completes.
            </p>
          </div>
        )}

        {exportSuccess && !isExportingVideo && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{exportSuccess}</span>
          </div>
        )}

        {exportError && !isExportingVideo && (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 px-4 py-3 text-xs text-rose-800 dark:text-rose-200 leading-relaxed">
            {exportError}
          </div>
        )}
      </section>

      {/* Secondary Document & Project Exports */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Written Guide (HTML & PDF)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Generate a standalone printable manual with numbered steps, embedded screenshots, tap markers, and tip notes in {ACCENT_LABEL[accent]}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => downloadPrintableHtmlManual(manual, accent)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Download HTML</span>
            </button>
            <button
              type="button"
              onClick={onPrintPdf}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Portable Project JSON
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Save this manual (including text, hand coordinates, and screenshots) to commit into GitHub or open on another computer.
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => downloadManualJson(manual)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileCode className="w-4 h-4" />
                <span>Export JSON</span>
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) onImportJsonFile(file);
                }}
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderInput className="w-4 h-4" />
                <span>Import JSON</span>
              </button>
            </div>
            {importNotice && (
              <p className="text-xs text-slate-600 dark:text-slate-300">{importNotice}</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
