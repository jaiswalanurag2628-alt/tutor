/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Monitor, Calendar, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface LiveClassScreenProps {
  onTapJoinClass: () => void;
  onGoBack: () => void;
  highlighted: boolean;
  showTapCircle: boolean;
}

export default function LiveClassScreen({ onTapJoinClass, onGoBack, highlighted, showTapCircle }: LiveClassScreenProps) {
  return (
    <div className="w-full h-full bg-[#f8f9fa] flex flex-col justify-between overflow-hidden relative select-none font-sans text-stone-800">
      
      {/* Top Status Bar */}
      <div className="px-5 pt-2.5 pb-1.5 flex justify-between items-center text-xs text-stone-600 font-medium bg-white z-10 shrink-0">
        <span>5:18</span>
        <div className="flex items-center space-x-1">
          <span className="text-[10px] bg-stone-100 px-1 rounded font-bold tracking-tight">VoLTE</span>
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
            <path d="M12 3c-4.97 0-9 4.03-9 9 0 2.12.74 4.07 1.97 5.61L4.35 19.4c3.9 3.89 10.21 3.89 14.1 0l1.38-1.79C21.03 16.07 21 14.12 21 12c0-4.97-4.03-9-9-9zm0 15c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z" />
          </svg>
          <div className="w-5 h-2.5 border border-stone-600 rounded-sm p-0.5 flex items-center">
            <div className="w-1.5 h-full bg-stone-600 rounded-2xs" />
          </div>
          <span className="text-[10px]">15%</span>
        </div>
      </div>

      {/* Top Navigation Bar with Back Arrow */}
      <div className="w-full bg-white px-3 py-3 border-b border-stone-100/50 flex items-center space-x-4 z-10">
        <button 
          onClick={onGoBack} 
          className="p-1 text-stone-700 hover:bg-stone-50 rounded-full transition-colors active:scale-95"
        >
          <ArrowLeft className="w-5.5 h-5.5" />
        </button>
        <span className="text-base font-bold text-stone-800">Live Classes</span>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        
        {/* Card 1: 1 Live Class Missed */}
        <div className="bg-white rounded-xl border border-stone-100 shadow-2xs flex items-center p-3.5 border-l-[6px] border-l-rose-400">
          <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center text-rose-500 mr-3.5">
            <div className="text-xl">🪑</div>
          </div>
          <div>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-lg font-extrabold text-rose-500">1</span>
              <span className="text-sm font-semibold text-stone-700">Live Class Missed</span>
            </div>
          </div>
        </div>

        {/* Card 2: No Live Class Attended Yet */}
        <div className="bg-white rounded-xl border border-stone-100 shadow-2xs flex items-center p-3.5 border-l-[6px] border-l-amber-400">
          <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center text-amber-500 mr-3.5">
            <div className="text-xl">💻</div>
          </div>
          <div>
            <span className="text-sm font-semibold text-stone-700">No Live Class Attended Yet</span>
          </div>
        </div>

        {/* Today Live Class Section */}
        <div className="pt-2">
          <h2 className="text-lg font-bold text-stone-900 tracking-tight mb-3">Today Live Class</h2>
          
          {/* Class Card */}
          <div className="bg-[#6b8fac] rounded-2xl p-4 text-white shadow-md relative overflow-hidden flex flex-col justify-between min-h-[170px] border border-stone-200/10">
            {/* Subtle card design element */}
            <div className="absolute right-0 top-0 opacity-10 text-9xl -translate-y-10 translate-x-10 pointer-events-none select-none font-sans font-black">
              A
            </div>

            <div className="space-y-1.5 z-10">
              <div className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-md inline-block">
                Class - VI-A
              </div>
              <h3 className="text-base font-extrabold tracking-wide uppercase">
                Subject - ENGLISH
              </h3>
              <div className="text-xs text-blue-100 font-medium space-y-0.5">
                <p>Time - 17:10-18:10</p>
                <p>Teacher - EKTA MADAN</p>
              </div>
            </div>

            {/* Join Class Button Container with Click Interactivity */}
            <div className="mt-4 relative self-start w-full">
              <button
                id="join-class-button"
                onClick={onTapJoinClass}
                className="w-full py-2.5 bg-[#5cede5] hover:bg-[#4ddbd3] active:scale-98 text-stone-900 font-bold text-sm tracking-wide rounded-lg transition-all duration-300 shadow-sm border border-[#4ddbd3]"
              >
                Join Class
              </button>

              {/* Glowing ring when highlighted in Scene 3 */}
              {highlighted && (
                <motion.div
                  className="absolute -inset-1 rounded-lg border-2 border-yellow-300 z-10 pointer-events-none"
                  animate={{ scale: [0.99, 1.03, 0.99], opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
            </div>
          </div>
        </div>

        {/* Upcoming Live Class Section */}
        <div className="pt-2">
          <h2 className="text-base font-bold text-stone-800 tracking-tight mb-2.5">Upcoming Live Class</h2>
          
          <div className="bg-white rounded-xl border border-stone-100 shadow-2xs p-3.5 space-y-1">
            <h4 className="text-xs font-bold text-stone-700 uppercase">
              ENGLISH - EKTA MADAN
            </h4>
            <p className="text-[10px] text-stone-400 font-medium">
              2026-07-19 to 2026-07-19, Time : 17:10-18:10
            </p>
          </div>
        </div>

        {/* Pagination buttons matching screenshot */}
        <div className="flex justify-center items-center space-x-3.5 pt-4">
          <button className="px-4 py-1.5 bg-[#4285f4] hover:bg-blue-600 active:scale-95 text-white font-bold text-xs rounded-md shadow-xs transition-colors">
            Previous
          </button>
          <span className="text-xs font-semibold text-stone-600">1 / 1</span>
          <button className="px-4 py-1.5 bg-stone-200 text-stone-400 font-bold text-xs rounded-md cursor-not-allowed">
            Next
          </button>
        </div>

      </div>

      {/* Modern Home Indicator Line (matches phone screenshot style) */}
      <div className="w-full bg-white py-2.5 flex justify-center items-center border-t border-stone-50 z-10">
        <div className="w-28 h-1 bg-stone-300 rounded-full" />
      </div>

    </div>
  );
}
