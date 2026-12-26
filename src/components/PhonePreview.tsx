/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef } from 'react';
import { ImagePlus } from 'lucide-react';
import { ManualPlatform, ManualStep } from '../types';
import HomeScreen from './HomeScreen';
import LiveClassScreen from './LiveClassScreen';
import ZoomScreen from './ZoomScreen';
import TapHandPointer from './TapHandPointer';

interface PhonePreviewProps {
  step: ManualStep;
  stepNumber: number;
  platform?: ManualPlatform;
  websiteUrl?: string;
  editingHand?: boolean;
  onUpdateHandPos?: (pos: { x: number; y: number }) => void;
  onHandTap?: () => void;
  onUploadClick?: () => void;
  onGoBack?: () => void;
  onFinishDemo?: () => void;
  className?: string;
}

export default function PhonePreview({
  step,
  stepNumber,
  platform = 'mobile',
  websiteUrl,
  editingHand = false,
  onUpdateHandPos,
  onHandTap,
  onUploadClick,
  onGoBack,
  onFinishDemo,
  className = '',
}: PhonePreviewProps) {
  const displayRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!displayRef.current || !onUpdateHandPos) return;
    const rect = displayRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const x = Math.round(Math.min(96, Math.max(4, rawX)) * 10) / 10;
    const y = Math.round(Math.min(96, Math.max(4, rawY)) * 10) / 10;
    onUpdateHandPos({ x, y });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editingHand) return;
    e.preventDefault();
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if unsupported
    }
    updateFromPointer(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editingHand || !draggingRef.current) return;
    e.preventDefault();
    updateFromPointer(e);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const shouldShowHand = step.showHand || editingHand;

  const renderScreenContent = () => {
    if (step.screenType === 'upload' && step.screenshotDataUrl) {
      return (
        <div className="relative w-full h-full bg-white overflow-hidden select-none flex items-center justify-center">
          <img
            src={step.screenshotDataUrl}
            alt={step.en.title || `Step ${stepNumber}`}
            draggable={false}
            referrerPolicy="no-referrer"
            className={`w-full h-full pointer-events-none ${
              step.fit === 'cover' ? 'object-cover' : 'object-contain'
            }`}
          />
        </div>
      );
    }

    if (step.screenType === 'builtin-home') {
      return (
        <HomeScreen
          onTapLiveClasses={() => onHandTap?.()}
          highlighted={step.showHand}
          showTapCircle={false}
        />
      );
    }

    if (step.screenType === 'builtin-live') {
      return (
        <LiveClassScreen
          onTapJoinClass={() => onHandTap?.()}
          onGoBack={() => onGoBack?.()}
          highlighted={step.showHand}
          showTapCircle={false}
        />
      );
    }

    if (step.screenType === 'builtin-zoom') {
      return (
        <ZoomScreen
          onLeave={() => onGoBack?.()}
          onFinishTutorial={() => onFinishDemo?.()}
        />
      );
    }

    return (
      <div className="w-full h-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center gap-3 select-none">
        <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400">
          <ImagePlus className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-800">No screenshot yet</p>
          <p className="text-xs text-slate-500 max-w-[240px] leading-relaxed">
            {platform === 'web'
              ? `Upload a desktop website screenshot for Step ${stepNumber} to preview it here.`
              : `Upload a mobile app screenshot for Step ${stepNumber} to preview it here.`}
          </p>
        </div>
        {onUploadClick && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUploadClick();
            }}
            className="mt-1 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Upload Screenshot
          </button>
        )}
      </div>
    );
  };

  const renderOverlay = () => (
    <>
      {renderScreenContent()}

      {shouldShowHand && (
        <div
          className="absolute z-30 pointer-events-none"
          style={{
            left: `${step.handPos.x}%`,
            top: `${step.handPos.y}%`,
          }}
        >
          {!editingHand && onHandTap && (
            <button
              type="button"
              aria-label="Tap target"
              onClick={(e) => {
                e.stopPropagation();
                onHandTap();
              }}
              className="absolute -left-7 -top-7 w-14 h-14 rounded-full pointer-events-auto cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            />
          )}
          <TapHandPointer tapping={!editingHand} editing={editingHand} />
        </div>
      )}
    </>
  );

  if (platform === 'web') {
    return (
      <div
        className={`relative w-full max-w-[680px] rounded-2xl overflow-hidden bg-slate-900 border border-slate-300 dark:border-slate-700 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.28)] flex flex-col ${className}`}
      >
        {/* Desktop Browser Chrome */}
        <div className="h-9 px-3.5 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex-1 min-w-0 h-6 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 flex items-center">
            <span className="truncate text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {websiteUrl?.trim() || 'https://app.example.com'}
            </span>
          </div>
        </div>

        {/* 16:10 Browser Viewport */}
        <div
          ref={displayRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`w-full aspect-[16/10] bg-white relative overflow-hidden ${
            editingHand ? 'cursor-crosshair touch-none select-none' : ''
          }`}
        >
          <div className="w-full h-full relative">{renderOverlay()}</div>

          {editingHand && (
            <div className="absolute top-3 inset-x-3 z-40 pointer-events-none flex justify-center">
              <div className="bg-slate-950/90 text-white px-3 py-1.5 rounded-lg text-[11px] font-medium shadow-md text-center border border-slate-700">
                Click or drag to place the fingertip
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full max-w-[330px] aspect-[9/19] bg-slate-900 rounded-[44px] px-2.5 pt-2 pb-2.5 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.4)] border-[4px] border-slate-700/90 flex flex-col ${className}`}
    >
      {/* Slim Top Bezel Speaker Slit */}
      <div className="h-5 flex items-center justify-center gap-2 shrink-0">
        <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />
        <div className="w-12 h-1 rounded-full bg-slate-800" />
      </div>

      {/* Unobstructed Inner Glass Display */}
      <div
        ref={displayRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`flex-1 min-h-0 rounded-[32px] overflow-hidden bg-white relative flex flex-col ${
          editingHand ? 'cursor-crosshair touch-none select-none' : ''
        }`}
      >
        <div className="w-full h-full relative">{renderOverlay()}</div>

        {editingHand && (
          <div className="absolute top-2.5 inset-x-2.5 z-40 pointer-events-none flex justify-center">
            <div className="bg-slate-950/90 text-white px-3 py-1.5 rounded-lg text-[11px] font-medium shadow-md text-center border border-slate-700">
              Click or drag to place the fingertip
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bezel Indicator */}
      <div className="h-3 shrink-0 flex items-center justify-center">
        <div className="w-16 h-1 rounded-full bg-slate-800/80" />
      </div>
    </div>
  );
}
