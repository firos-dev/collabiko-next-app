import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  TrendingUp,
  Zap,
  ShieldCheck,
  Cpu,
  ArrowUpRight,
  Lock,
  Instagram,
  Youtube,
  Twitter,
  Radio,
  Share2,
  Heart,
  MessageCircle,
} from 'lucide-react';
import influencerImg from '../assets/futuristic_influencer.jpg';

export function FuturisticHeroVisual() {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="relative w-full max-w-[560px] lg:max-w-[600px] aspect-square mx-auto flex items-center justify-center select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* ================= BACKGROUND GLOW & NEON AURAS ================= */}
      <div className="absolute inset-0 -z-10 flex items-center justify-center pointer-events-none">
        {/* Main pulsating energy gradient */}
        <motion.div
          className="w-[360px] sm:w-[460px] h-[360px] sm:h-[460px] rounded-full bg-gradient-to-tr from-blue-600/35 via-purple-600/30 to-pink-500/25 blur-[95px]"
          animate={{
            scale: isHovered ? [1, 1.12, 1.04] : [1, 1.06, 1],
            opacity: isHovered ? [0.65, 0.9, 0.7] : [0.5, 0.7, 0.5],
            rotate: [0, 90, 180, 270, 360],
          }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
        />
        {/* Secondary cyan highlight */}
        <motion.div
          className="absolute w-[280px] h-[280px] rounded-full bg-cyan-400/25 blur-[75px]"
          animate={{
            x: isHovered ? [-35, 35, -35] : [-18, 18, -18],
            y: isHovered ? [25, -25, 25] : [12, -12, 12],
          }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* ================= CYBERNETIC BACKGROUND HUD RINGS ================= */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-60 dark:opacity-85">
        <svg className="w-full h-full" viewBox="0 0 600 600" fill="none">
          <defs>
            <linearGradient id="cyberGlowHero" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#ec4899" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="beamGradHero" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
          </defs>

          {/* Outer Rotating HUD Dash Ring */}
          <motion.circle
            cx="300"
            cy="300"
            r="260"
            stroke="url(#cyberGlowHero)"
            strokeWidth="1.5"
            strokeDasharray="10 18 3 18"
            strokeOpacity="0.4"
            animate={{ rotate: 360 }}
            transition={{ duration: 55, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '300px 300px' }}
          />

          {/* Middle Counter-Rotating Coordinate Ring */}
          <motion.circle
            cx="300"
            cy="300"
            r="215"
            stroke="currentColor"
            className="text-cyan-400/40"
            strokeWidth="1.2"
            strokeDasharray="5 10"
            animate={{ rotate: -360 }}
            transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '300px 300px' }}
          />

          {/* Corner HUD Crosshairs */}
          <line x1="300" y1="20" x2="300" y2="50" stroke="#06b6d4" strokeWidth="2" strokeOpacity="0.6" />
          <line x1="300" y1="550" x2="300" y2="580" stroke="#06b6d4" strokeWidth="2" strokeOpacity="0.6" />
          <line x1="20" y1="300" x2="50" y2="300" stroke="#ec4899" strokeWidth="2" strokeOpacity="0.6" />
          <line x1="550" y1="300" x2="580" y2="300" stroke="#ec4899" strokeWidth="2" strokeOpacity="0.6" />
        </svg>
      </div>

      {/* ================= CENTRAL FUTURISTIC INFLUENCER IMAGE FRAME ================= */}
      <motion.div
        className="relative z-20 w-[78%] h-[78%] rounded-3xl p-[2px] bg-gradient-to-tr from-cyan-500 via-purple-500 to-pink-500 shadow-[0_0_50px_rgba(6,182,212,0.35)]"
        animate={{
          y: isHovered ? [-6, 6, -6] : [-4, 4, -4],
          rotate: isHovered ? [0, 0.5, 0] : [0, -0.5, 0],
        }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="w-full h-full rounded-3xl overflow-hidden relative bg-slate-950/90 border border-white/20 group">
          {/* Main Futuristic Influencer Vector Image */}
          <img
            src={influencerImg}
            alt="Futuristic AI Content Creator Influencer"
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
          />

          {/* Hologram scanline animation traversing up/down */}
          <motion.div
            className="absolute inset-x-0 h-1.5 bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent pointer-events-none"
            animate={{ top: ['0%', '100%', '0%'] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          />

          {/* Hologram top edge badge */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/85 backdrop-blur-md border border-cyan-400/40 flex items-center gap-1.5 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300">
              LIVE HOLOGRAPHIC FEED
            </span>
          </div>

          {/* Engagement Floating Tags inside the frame */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/15">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs shadow-md">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs font-bold text-white leading-tight">@Future_Mia</p>
                <p className="text-[10px] font-mono text-cyan-300">Top Verified Creator</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <span className="flex items-center gap-1 text-pink-400 font-bold">
                <Heart className="w-3.5 h-3.5 fill-pink-400" /> 142K
              </span>
              <span className="flex items-center gap-1 text-cyan-400 font-bold">
                <Share2 className="w-3.5 h-3.5" /> 28K
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ================= FLOATING TELEMETRY CARD 1: AI MATCH SCORE (TOP RIGHT) ================= */}
      <motion.div
        className="absolute -top-3 sm:top-0 -right-2 sm:right-0 z-30"
        animate={{
          y: [-6, 8, -6],
          rotate: isHovered ? [0, 1.5, 0] : [0, -1, 0],
        }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-900/90 dark:bg-slate-950/95 border border-cyan-400/40 backdrop-blur-xl shadow-[0_12px_35px_rgba(6,182,212,0.3)] flex items-center gap-3">
          <div className="relative flex items-center justify-center">
            {/* Circular mini progress ring */}
            <svg className="w-11 h-11 -rotate-90">
              <circle cx="22" cy="22" r="18" stroke="rgba(255,255,255,0.1)" strokeWidth="3" fill="none" />
              <motion.circle
                cx="22"
                cy="22"
                r="18"
                stroke="url(#cyanPinkGradHero)"
                strokeWidth="3.5"
                strokeDasharray="113"
                strokeDashoffset="6"
                strokeLinecap="round"
                fill="none"
              />
              <defs>
                <linearGradient id="cyanPinkGradHero" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute text-[10px] font-mono font-bold text-cyan-300">99%</span>
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-cyan-400 animate-pulse" />
              <p className="text-[10px] uppercase font-mono tracking-wider text-cyan-300/90 font-semibold">
                AI Match Score
              </p>
            </div>
            <p className="text-xs sm:text-sm font-bold text-white flex items-center gap-1">
              Neural Precision
              <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
            </p>
            {/* Equalizer animation */}
            <div className="flex items-end gap-0.5 h-2.5 mt-1">
              {[65, 100, 45, 85, 95, 50, 90].map((h, idx) => (
                <motion.span
                  key={idx}
                  className="w-1 bg-gradient-to-t from-cyan-500 to-purple-400 rounded-full"
                  animate={{ height: ['20%', `${h}%`, '30%'] }}
                  transition={{ duration: 1 + idx * 0.2, repeat: Infinity, ease: 'easeInOut' }}
                />
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      {/* ================= FLOATING TELEMETRY CARD 2: REAL-TIME ESCROW & PAYOUT (BOTTOM LEFT) ================= */}
      <motion.div
        className="absolute -bottom-4 sm:-bottom-2 -left-2 sm:left-0 z-30"
        animate={{
          y: [8, -7, 8],
          rotate: isHovered ? [0, -1.5, 0] : [0, 1, 0],
        }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
      >
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-900/90 dark:bg-slate-950/95 border border-emerald-400/40 backdrop-blur-xl shadow-[0_12px_35px_rgba(16,185,129,0.25)] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-inner">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <p className="text-[10px] uppercase font-mono tracking-wider text-emerald-300 font-semibold">
                Smart Escrow Locked
              </p>
            </div>
            <p className="text-xs sm:text-sm font-black text-white font-mono tracking-tight">$12,500.00 USD</p>
            <p className="text-[9px] text-slate-300 font-medium">Instant Payout on Verification</p>
          </div>
        </div>
      </motion.div>

      {/* ================= FLOATING TELEMETRY CARD 3: MULTI-CHANNEL MATRIX (TOP LEFT) ================= */}
      <motion.div
        className="absolute top-10 sm:top-12 -left-3 sm:-left-2 z-30"
        animate={{
          y: [-5, 6, -5],
          x: [-2, 3, -2],
        }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
      >
        <div className="px-3 py-2 rounded-xl bg-slate-900/85 dark:bg-slate-950/90 border border-indigo-400/30 backdrop-blur-xl shadow-lg flex items-center gap-2.5">
          <div className="flex items-center -space-x-1.5">
            <div className="w-6 h-6 rounded-lg bg-pink-500/20 border border-pink-400/40 flex items-center justify-center text-pink-400">
              <Instagram className="w-3.5 h-3.5" />
            </div>
            <div className="w-6 h-6 rounded-lg bg-red-500/20 border border-red-400/40 flex items-center justify-center text-red-400">
              <Youtube className="w-3.5 h-3.5" />
            </div>
            <div className="w-6 h-6 rounded-lg bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-400">
              <Twitter className="w-3.5 h-3.5" />
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold text-white leading-tight">Multi-Sync</p>
            <p className="text-[8px] font-mono text-indigo-300 uppercase">Omnichannel Hub</p>
          </div>
        </div>
      </motion.div>

      {/* ================= FLOATING TELEMETRY CARD 4: LIVE ROI SPIKE (BOTTOM RIGHT) ================= */}
      <motion.div
        className="absolute bottom-8 sm:bottom-10 -right-3 sm:-right-2 z-30"
        animate={{
          y: [6, -6, 6],
          x: [2, -2, 2],
        }}
        transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
      >
        <div className="px-3.5 py-2.5 rounded-xl bg-slate-900/85 dark:bg-slate-950/90 border border-purple-400/30 backdrop-blur-xl shadow-lg flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="text-[11px] font-black text-emerald-400 font-mono">+380% ROI</span>
              <ArrowUpRight className="w-3 h-3 text-emerald-400" />
            </div>
            <p className="text-[9px] text-slate-300 font-mono">Live Campaign Surge</p>
          </div>
        </div>
      </motion.div>

      {/* ================= AMBIENT ORBITING PARTICLES ================= */}
      {[
        { top: '15%', left: '45%', color: 'bg-cyan-400', size: 'w-2 h-2', delay: 0 },
        { top: '80%', left: '55%', color: 'bg-pink-400', size: 'w-2.5 h-2.5', delay: 1.2 },
        { top: '30%', left: '90%', color: 'bg-purple-400', size: 'w-1.5 h-1.5', delay: 2.1 },
        { top: '70%', left: '10%', color: 'bg-blue-400', size: 'w-2 h-2', delay: 0.7 },
      ].map((p, idx) => (
        <motion.div
          key={idx}
          className={`absolute rounded-full ${p.color} ${p.size} blur-[0.5px] shadow-[0_0_8px_currentColor] pointer-events-none`}
          style={{ top: p.top, left: p.left }}
          animate={{
            scale: [0.8, 1.6, 0.8],
            opacity: [0.3, 0.9, 0.3],
            y: [-8, 8, -8],
          }}
          transition={{ duration: 3.5 + idx, repeat: Infinity, ease: 'easeInOut', delay: p.delay }}
        />
      ))}
    </div>
  );
}
