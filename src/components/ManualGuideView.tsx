/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FileDown, Printer } from 'lucide-react';
import { ManualProject, VoiceAccent } from '../types';
import { downloadPrintableHtmlManual } from '../utils/storage';

interface ManualGuideViewProps {
  manual: ManualProject;
  accent: VoiceAccent;
  onJumpToStep: (index: number) => void;
}

export default function ManualGuideView({
  manual,
  accent,
  onJumpToStep,
}: ManualGuideViewProps) {
  const isHindi = accent === 'hi-IN';
  const isWeb = manual.platform === 'web';
  const langKey = isHindi ? 'hi' : 'en';
  const updatedDate = new Date(manual.updatedAt || Date.now()).toLocaleDateString(
    isHindi ? 'hi-IN' : 'en-US',
    { year: 'numeric', month: 'long', day: 'numeric' }
  );

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Action strip (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-8 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="text-sm text-slate-600 dark:text-slate-400">
          {isHindi ? 'हिन्दी मैनुअल प्रीव्यू' : 'English Manual Preview'}
          <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-700">·</span>
          <span>{isWeb ? 'Web Guide' : 'Mobile Guide'}</span>
          <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-slate-700">·</span>
          <span className="tabular-nums">{manual.steps.length} {manual.steps.length === 1 ? 'Step' : 'Steps'}</span>
        </div>
        <div className="flex items-center gap-2.5">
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
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Document body */}
      <article className={`print-clean bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 space-y-10 ${isHindi ? 'font-hindi' : ''}`}>
        <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            {manual.title}
          </h1>
          {manual.description && (
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              {manual.description}
            </p>
          )}
          <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {manual.author && (
              <>
                <span>{manual.author}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="tabular-nums">{manual.steps.length} {manual.steps.length === 1 ? 'step' : 'steps'}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {updatedDate}</span>
          </div>
        </header>

        <div className="space-y-8">
          {manual.steps.map((step, index) => {
            const t = step[langKey];
            const hasUpload = step.screenType === 'upload' && Boolean(step.screenshotDataUrl);

            return (
              <section
                key={step.id}
                className={`print-step pb-8 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 last:pb-0 ${
                  isWeb ? 'flex flex-col gap-6' : 'grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6'
                }`}
              >
                {/* Screenshot thumbnail */}
                <div className={isWeb ? 'w-full' : 'mx-auto md:mx-0 w-[180px] md:w-[200px]'}>
                  <div
                    className={`rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 ${
                      isWeb ? 'flex flex-col' : 'relative aspect-[9/19] flex items-center justify-center'
                    }`}
                  >
                    {isWeb && (
                      <div className="h-7 px-3 bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="w-2 h-2 rounded-full bg-rose-400/90" />
                          <span className="w-2 h-2 rounded-full bg-amber-400/90" />
                          <span className="w-2 h-2 rounded-full bg-emerald-400/90" />
                        </div>
                        <span className="ml-1 flex-1 min-w-0 truncate rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {manual.websiteUrl?.trim() || 'https://app.example.com'}
                        </span>
                      </div>
                    )}
                    <div
                      className={`relative w-full ${
                        isWeb ? 'aspect-[16/10]' : 'h-full'
                      } flex items-center justify-center`}
                    >
                      {hasUpload ? (
                        <>
                          <img
                            src={step.screenshotDataUrl}
                            alt={t.title || `Step ${index + 1}`}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full ${step.fit === 'cover' ? 'object-cover' : 'object-contain'}`}
                          />
                          {step.showHand && (
                            <div
                              className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center border-2 border-white shadow-md tabular-nums"
                              style={{ left: `${step.handPos.x}%`, top: `${step.handPos.y}%` }}
                            >
                              {index + 1}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="p-4 text-center space-y-1">
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {step.screenType === 'builtin-home'
                              ? 'Home Screen'
                              : step.screenType === 'builtin-live'
                                ? 'Live Classes'
                                : step.screenType === 'builtin-zoom'
                                  ? 'Live Class / Zoom'
                                  : isWeb
                                    ? 'No web screenshot'
                                    : 'No screenshot'}
                          </p>
                          {step.showHand && (
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                              {isWeb ? 'Click' : 'Tap'} at {Math.round(step.handPos.x)}%, {Math.round(step.handPos.y)}%
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Step copy */}
                <div className="flex flex-col justify-center space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                      {index + 1}. {t.label || `Step ${index + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToStep(index)}
                      className="no-print text-xs font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Edit step
                    </button>
                  </div>

                  {t.title && (
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
                      {t.title}
                    </h2>
                  )}

                  {t.instruction && (
                    <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed max-w-prose">
                      {t.instruction}
                    </p>
                  )}

                  {t.voiceover && t.voiceover.trim() !== t.instruction.trim() && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 px-4 py-3 space-y-1">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Narration script
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {t.voiceover}
                      </p>
                    </div>
                  )}

                  {t.tip && (
                    <div className="rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 px-4 py-3 space-y-1">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                        Tip
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {t.tip}
                      </p>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </article>
    </div>
  );
}
