/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Video as VideoIcon, VideoOff, Share2, Users, MoreHorizontal, ShieldCheck, PhoneOff, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ZoomScreenProps {
  onLeave: () => void;
  onFinishTutorial: () => void;
  classTime?: string;
  subjectName?: string;
  teacherName?: string;
}

export default function ZoomScreen({ onLeave, onFinishTutorial, classTime = "17:10-18:10", subjectName = "ENGLISH", teacherName = "EKTA MADAN" }: ZoomScreenProps) {
  const [connecting, setConnecting] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [videoActive, setVideoActive] = useState(true);
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    // 1.5s connecting loader
    const timer = setTimeout(() => {
      setConnecting(false);
    }, 1500);

    // After 4s in meeting, trigger celebration/outro
    const celebTimer = setTimeout(() => {
      setShowCelebration(true);
    }, 4500);

    return () => {
      clearTimeout(timer);
      clearTimeout(celebTimer);
    };
  }, []);

  return (
    <div className="w-full h-full bg-[#0e0f12] flex flex-col justify-between overflow-hidden relative select-none font-sans text-white">
      
      <AnimatePresence mode="wait">
        {connecting ? (
          /* Scene 4 Zoom Connection Screen */
          <motion.div
            key="connecting"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center p-6 space-y-6 bg-[#0B0C0E]"
          >
            {/* Zoom Logo */}
            <div className="w-20 h-20 bg-[#2D8CFF] rounded-3xl flex items-center justify-center shadow-lg relative">
              <VideoIcon className="w-12 h-12 text-white fill-current" />
              <motion.div 
                className="absolute inset-0 rounded-3xl border-4 border-[#2D8CFF]/50"
                animate={{ scale: [1, 1.2, 1], opacity: [1, 0, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-100">Launching Zoom</h3>
              <p className="text-xs text-slate-400">Connecting to SchoolMitra Live Session...</p>
            </div>

            {/* Spinner */}
            <div className="w-8 h-8 border-3 border-slate-700 border-t-[#2D8CFF] rounded-full animate-spin" />

            <div className="text-center pt-8 text-[11px] text-slate-500 font-mono space-y-1">
              <p>Meeting ID: 813 9022 1782</p>
              <p>Passcode: schoolmitra</p>
            </div>
          </motion.div>
        ) : (
          /* Active Zoom Meeting Room */
          <motion.div
            key="meeting"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col justify-between relative h-full w-full"
          >
            {/* Top Toolbar */}
            <div className="bg-[#16181c]/90 px-4 py-3 flex justify-between items-center z-10">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-[11px] font-mono text-stone-300">ZOOM • Recording...</span>
              </div>
              <div className="text-center">
                <p className="text-xs font-bold text-white tracking-wide">{subjectName} CLASS</p>
                <p className="text-[9px] text-slate-400 font-medium">Teacher: {teacherName}</p>
              </div>
              <button 
                onClick={onLeave}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-[10px] font-bold rounded-md transition-colors"
              >
                Leave
              </button>
            </div>

            {/* Simulated Live Blackboard Feed */}
            <div className="flex-1 relative bg-[#1E232B] flex flex-col items-center justify-center px-4 overflow-hidden">
              
              {/* Slate blackboard illustration */}
              <div className="w-full max-w-[90%] bg-emerald-900 border-8 border-amber-800 rounded-xl p-4 shadow-xl flex flex-col justify-between aspect-video relative">
                
                {/* Chalk Dust Overlay */}
                <div className="absolute inset-0 bg-white/2 opacity-5 pointer-events-none" />

                {/* Chalk writing */}
                <div className="text-center space-y-2 font-mono">
                  <p className="text-[10px] text-yellow-300 font-bold uppercase tracking-wider">★ SchoolMitra Live Classroom ★</p>
                  <h2 className="text-sm font-bold text-white border-b border-dashed border-emerald-700 pb-1.5 leading-tight">
                    Topic: Present Continuous Tense
                  </h2>
                  <p className="text-[9px] text-emerald-200 leading-relaxed text-left pl-2">
                    1. Subject + is/am/are + V1 + ing
                  </p>
                  <p className="text-[9px] text-emerald-200 leading-relaxed text-left pl-2">
                    2. Example: We <span className="underline decoration-yellow-400">are learning</span> on SchoolMitra.
                  </p>
                </div>

                <div className="flex justify-between items-center mt-3 text-[8px] text-emerald-300/80 font-mono">
                  <span>Student Attendance: 28</span>
                  <span>July 2026</span>
                </div>
              </div>

              {/* Teacher Picture-in-Picture Box (Bottom Left) */}
              <div className="absolute bottom-4 left-4 w-20 h-28 bg-[#2A313C] rounded-lg border border-slate-700 overflow-hidden shadow-md flex flex-col justify-between">
                <div className="flex-1 flex items-center justify-center bg-sky-950">
                  {/* animated face */}
                  <div className="text-2xl animate-pulse">👩‍🏫</div>
                </div>
                <div className="bg-slate-900/80 px-1 py-0.5 text-center">
                  <p className="text-[8px] font-bold truncate">Mrs. Ekta Madan</p>
                </div>
              </div>

              {/* Your Self Video (Bottom Right) */}
              <div className="absolute bottom-4 right-4 w-20 h-28 bg-slate-800 rounded-lg border border-slate-700 overflow-hidden shadow-md flex flex-col justify-between">
                <div className="flex-1 flex items-center justify-center bg-amber-950">
                  <div className="text-2xl">🧑‍🎓</div>
                </div>
                <div className="bg-slate-900/80 px-1 py-0.5 text-center">
                  <p className="text-[8px] font-bold truncate">You (Class VI)</p>
                </div>
              </div>

            </div>

            {/* Bottom Toolbar Controls (Zoom Mobile UI replica) */}
            <div className="bg-[#16181c] px-4 py-3 flex justify-between items-center border-t border-slate-800/50 z-10">
              <button 
                onClick={() => setMicActive(!micActive)} 
                className={`flex flex-col items-center space-y-1 text-slate-300 hover:text-white transition-colors`}
              >
                {micActive ? (
                  <Mic className="w-5 h-5 text-emerald-400" />
                ) : (
                  <MicOff className="w-5 h-5 text-rose-500" />
                )}
                <span className="text-[9px] font-medium">{micActive ? 'Unmuted' : 'Muted'}</span>
              </button>

              <button 
                onClick={() => setVideoActive(!videoActive)} 
                className="flex flex-col items-center space-y-1 text-slate-300 hover:text-white transition-colors"
              >
                {videoActive ? (
                  <VideoIcon className="w-5 h-5 text-emerald-400" />
                ) : (
                  <VideoOff className="w-5 h-5 text-rose-500" />
                )}
                <span className="text-[9px] font-medium">{videoActive ? 'Video On' : 'Video Off'}</span>
              </button>

              <button className="flex flex-col items-center space-y-1 text-slate-300 hover:text-white transition-colors">
                <Share2 className="w-5 h-5 text-slate-300" />
                <span className="text-[9px] font-medium">Share</span>
              </button>

              <button className="flex flex-col items-center space-y-1 text-slate-300 hover:text-white transition-colors relative">
                <Users className="w-5 h-5 text-slate-300" />
                <span className="absolute -top-1 -right-1 bg-blue-500 text-[8px] px-1 rounded-full font-bold">29</span>
                <span className="text-[9px] font-medium">Participants</span>
              </button>

              <button className="flex flex-col items-center space-y-1 text-slate-300 hover:text-white transition-colors">
                <MoreHorizontal className="w-5 h-5 text-slate-300" />
                <span className="text-[9px] font-medium">More</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Ending Celebration (Happy Learning!) */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="absolute inset-0 bg-stone-950/95 z-50 flex flex-col items-center justify-center p-6 text-center space-y-6"
          >
            {/* SchoolMitra Logo illustration */}
            <motion.div 
              className="w-20 h-20 bg-gradient-to-tr from-rose-500 to-amber-500 rounded-2xl flex items-center justify-center shadow-lg relative"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className="text-3xl">🎓</span>
              {/* sparkles */}
              <div className="absolute -top-1 -right-1 text-base">✨</div>
            </motion.div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-400 to-teal-400 tracking-tight">
                Happy Learning!
              </h2>
              <p className="text-sm text-stone-300 max-w-xs mx-auto leading-relaxed">
                You've successfully mastered joining your SchoolMitra live class.
              </p>
            </div>

            <div className="bg-stone-900 rounded-xl p-4 border border-stone-800 space-y-2.5 max-w-xs w-full">
              <div className="flex items-center space-x-2 text-rose-400 font-bold text-xs">
                <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>SchoolMitra Live Class Connected!</span>
              </div>
              <p className="text-[11px] text-stone-400 text-left leading-normal">
                Any future live online classes scheduled by your teachers can always be joined via this same Live Classes schedule board.
              </p>
            </div>

            <div className="flex space-x-3 w-full max-w-xs">
              <button
                onClick={onLeave}
                className="flex-1 py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white font-bold text-xs rounded-xl border border-stone-700 transition-colors active:scale-95"
              >
                Replay Tutorial
              </button>
              <button
                onClick={onFinishTutorial}
                className="flex-1 py-2.5 bg-gradient-to-r from-rose-500 to-amber-500 text-white font-bold text-xs rounded-xl hover:opacity-90 transition-opacity active:scale-95"
              >
                Finish Demo
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
