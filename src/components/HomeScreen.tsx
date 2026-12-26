/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Library, 
  CalendarDays, 
  BookOpen, 
  FolderOpen, 
  ClipboardList, 
  FileText, 
  Award, 
  PenTool, 
  PlayCircle, 
  Video, 
  Palette, 
  FileCheck,
  Bell,
  Gift,
  Home,
  GraduationCap,
  Sparkles
} from 'lucide-react';
import { motion } from 'motion/react';

interface HomeScreenProps {
  onTapLiveClasses: () => void;
  highlighted: boolean;
  showTapCircle: boolean;
}

export default function HomeScreen({ onTapLiveClasses, highlighted, showTapCircle }: HomeScreenProps) {
  // Grid items configuration based on the provided Home Screen screenshot
  const gridItems = [
    { id: 'library', name: 'Library', icon: Library, color: 'text-violet-600' },
    { id: 'lesson-plan', name: 'Lesson Plan', icon: CalendarDays, color: 'text-rose-500' },
    { id: 'book', name: 'Book', icon: BookOpen, color: 'text-slate-600' },
    { id: 'documents', name: 'Documents', icon: FolderOpen, color: 'text-blue-500' },
    { id: 'homework', name: 'Homework', icon: ClipboardList, color: 'text-amber-500' },
    { id: 'classwork', name: 'Classwork', icon: FileCheck, color: 'text-emerald-500' },
    { id: 'marks-entry', name: 'Marks Entry', icon: Award, color: 'text-purple-500' },
    { id: 'assessment', name: 'Assessment', icon: FileText, color: 'text-orange-500' },
    { id: 'live-classes', name: 'Live Classes', icon: PlayCircle, color: 'text-rose-600', isLive: true },
    { id: 'virtual-ptm', name: 'Virtual PTM', icon: Video, color: 'text-indigo-500' },
    { id: 'hobby-classes', name: 'Hobby Classes', icon: Palette, color: 'text-fuchsia-500' },
    { id: 'e-doc', name: 'E-Doc', icon: PenTool, color: 'text-cyan-500' },
  ];

  return (
    <div className="w-full h-full bg-[#fbf8f6] flex flex-col justify-between overflow-hidden relative select-none font-sans text-stone-800">
      
      {/* Top Status Bar */}
      <div className="px-5 pt-2.5 pb-1.5 flex justify-between items-center text-xs text-stone-600 font-medium z-10 shrink-0">
        <span>5:18</span>
        <div className="flex items-center space-x-1">
          <span className="text-[10px] bg-stone-200 px-1 rounded font-bold tracking-tight">VoLTE</span>
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 19.4c3.9 3.89 10.21 3.89 14.1 0l1.38-1.79C21.03 16.07 21 14.12 21 12c0-4.97-4.03-9-9-9zm0 15c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z" />
          </svg>
          <div className="w-5 h-2.5 border border-stone-600 rounded-sm p-0.5 flex items-center">
            <div className="w-1.5 h-full bg-stone-600 rounded-2xs" />
          </div>
          <span className="text-[10px]">15%</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 flex flex-col px-3.5 pt-1 overflow-y-auto">
        
        {/* Header Section (Matches gradient in screenshot) */}
        <div className="w-full bg-gradient-to-br from-rose-400 via-rose-500 to-amber-500 rounded-2xl p-4 text-white shadow-md relative overflow-hidden mb-4">
          <div className="absolute right-0 bottom-0 opacity-10 w-24 h-24 bg-white rounded-full translate-x-4 translate-y-4" />
          
          <div className="flex justify-between items-start mb-4">
            <div>
              <p className="text-xs text-rose-100 font-medium">Welcome</p>
              <h1 className="text-lg font-bold tracking-tight">EKTA MADAN</h1>
            </div>
            <div className="flex space-x-2.5 items-center">
              <button className="p-1.5 hover:bg-white/10 rounded-full transition-colors">
                <Gift className="w-5 h-5 text-rose-100" />
              </button>
              <button className="p-1.5 hover:bg-white/10 rounded-full transition-colors relative">
                <Bell className="w-5 h-5 text-rose-100" />
                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-yellow-300 rounded-full" />
              </button>
              <div className="w-10 h-10 rounded-full border-2 border-white/30 bg-amber-200 overflow-hidden flex items-center justify-center">
                {/* Modern Avatar Illustration */}
                <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center font-bold text-white text-sm">
                  EM
                </div>
              </div>
            </div>
          </div>

          {/* Story Telling Promo Card inside Header */}
          <div className="bg-white/95 backdrop-blur-xs rounded-xl p-3.5 text-stone-800 flex justify-between items-center shadow-xs">
            <div className="flex-1 pr-2">
              <h3 className="text-sm font-bold text-stone-900">Story Telling</h3>
              <p className="text-xs text-stone-500 mb-2.5">Coming Soon</p>
              <button disabled className="px-3 py-1 bg-stone-100 text-stone-400 rounded-full text-[10px] font-semibold tracking-wider uppercase border border-stone-200">
                Join Session
              </button>
            </div>
            <div className="w-16 h-16 relative flex items-center justify-center bg-rose-50 rounded-lg overflow-hidden">
              {/* Illustrated story figure (vector SVGs/emojis) */}
              <div className="text-3xl animate-bounce">📚</div>
              <div className="absolute bottom-1 right-1 text-lg">🧙‍♀️</div>
            </div>
          </div>
        </div>

        {/* Action Icons Grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-3">
          {gridItems.map((item) => {
            const IconComponent = item.icon;
            const isLiveButton = item.isLive;

            return (
              <div
                key={item.id}
                id={`grid-item-${item.id}`}
                onClick={isLiveButton ? onTapLiveClasses : undefined}
                className={`relative bg-white border border-stone-100/50 rounded-xl p-2.5 flex flex-col items-center justify-center shadow-xs cursor-pointer select-none group transition-all duration-300 ${
                  isLiveButton 
                    ? 'hover:shadow-md hover:border-rose-100 active:scale-95' 
                    : 'opacity-90 hover:bg-stone-50/50'
                }`}
              >
                {/* Highlight effects on Live Classes icon */}
                {isLiveButton && highlighted && (
                  <>
                    {/* Ring animation */}
                    <motion.div
                      className="absolute -inset-1 rounded-xl border-2 border-rose-500 z-10 pointer-events-none"
                      animate={{ scale: [0.98, 1.05, 0.98], opacity: [0.8, 1, 0.8] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    />
                    {/* Pulsing overlay */}
                    <span className="absolute -top-1 -right-1 flex h-3 w-3 z-20">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500 border border-white"></span>
                    </span>
                  </>
                )}

                <div className={`w-9 h-9 rounded-xl bg-[#fff2f1] flex items-center justify-center mb-1.5 transition-transform ${isLiveButton ? 'group-hover:scale-110' : ''}`}>
                  <IconComponent className={`w-5 h-5 ${item.color}`} />
                </div>
                
                <span className="text-[10px] font-semibold text-stone-700 text-center tracking-tight leading-tight">
                  {item.name}
                </span>

                {isLiveButton && (
                  <span className="absolute bottom-0.5 right-1.5 text-[7px] text-rose-500 font-extrabold animate-pulse uppercase tracking-wider">
                    Live
                  </span>
                )}
              </div>
            );
          })}
        </div>

      </div>

      {/* Bottom Nav Bar (Matches bottom of screenshot) */}
      <div className="w-full bg-white border-t border-stone-100 px-6 py-2.5 flex justify-between items-center text-xs font-semibold z-10 text-stone-400 shadow-lg">
        <button className="flex flex-col items-center space-y-1 hover:text-stone-700 transition-colors">
          <GraduationCap className="w-5 h-5 text-stone-400" />
          <span className="text-[10px]">My School</span>
        </button>
        <button className="flex flex-col items-center space-y-1 text-rose-500 transition-colors">
          <Home className="w-5 h-5 text-rose-500" />
          <span className="text-[10px] text-rose-500">Home</span>
        </button>
        <button className="flex flex-col items-center space-y-1 hover:text-stone-700 transition-colors">
          <Sparkles className="w-5 h-5 text-stone-400" />
          <span className="text-[10px]">Century Skills</span>
        </button>
      </div>

    </div>
  );
}
