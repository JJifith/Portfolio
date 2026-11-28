import { useEffect, useId, useRef, useState } from 'react';
import { useActiveScene } from '@/hooks/useActiveScene';
import { useTheme } from '@/hooks/useTheme';
import { directorState, type RobotPose as DirectorPose } from '@/lib/stageDirector';

type VisualPose =
  | DirectorPose
  | 'wipe'
  | 'wave'
  | 'idle-sit'
  | 'idle-sleep'
  | 'idle-pushup'
  | 'idle-yoga'
  | 'idle-stretch';

const GUIDE_ORDER = ['identity', 'about', 'work', 'experience', 'research', 'toolkit', 'education', 'contact'] as const;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function normalizeAngleDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d < -180) d += 360;
  return d;
}

function lerpAngleDeg(from: number, to: number, t: number): number {
  return normalizeAngleDeg(from + normalizeAngleDeg(to - from) * t);
}

function cubicBezier2D(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  p3x: number,
  p3y: number,
  t: number
): { x: number; y: number; vx: number; vy: number } {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const uuu = uu * u;
  const ttt = tt * t;

  const x = uuu * p0x + 3 * uu * t * p1x + 3 * u * tt * p2x + ttt * p3x;
  const y = uuu * p0y + 3 * uu * t * p1y + 3 * u * tt * p2y + ttt * p3y;

  const vx = 3 * uu * (p1x - p0x) + 6 * u * t * (p2x - p1x) + 3 * tt * (p3x - p2x);
  const vy = 3 * uu * (p1y - p0y) + 6 * u * t * (p2y - p1y) + 3 * tt * (p3y - p2y);

  return { x, y, vx, vy };
}

function quadSplineWaypoints(
  pts: Array<[number, number]>,
  t: number
): { x: number; y: number; vx: number; vy: number } {
  const n = pts.length - 1;
  const scaled = clamp(t, 0, 1) * n;
  const idx = Math.min(n - 1, Math.floor(scaled));
  const u = scaled - idx;
  const [ax, ay] = pts[idx];
  const [bx, by] = pts[idx + 1];
  const cx = (ax + bx) * 0.5 + (idx % 2 === 0 ? 18 : -18);
  const cy = (ay + by) * 0.5 - 18;
  const inv = 1 - u;
  const x = inv * inv * ax + 2 * inv * u * cx + u * u * bx;
  const y = inv * inv * ay + 2 * inv * u * cy + u * u * by;
  const vx = 2 * inv * (cx - ax) + 2 * u * (bx - cx);
  const vy = 2 * inv * (cy - ay) + 2 * u * (by - cy);
  return { x, y, vx, vy };
}

function tangentHeadingDeg(vx: number, vy: number): number {
  if (Math.hypot(vx, vy) < 1e-3) return 0;
  return normalizeAngleDeg((Math.atan2(vy, vx) * 180) / Math.PI + 90);
}

function catmullRomSpline(
  pts: Array<[number, number]>,
  t: number
): { x: number; y: number; vx: number; vy: number } {
  const n = pts.length - 1;
  const scaled = clamp(t, 0, 1) * n;
  const idx = Math.min(n - 1, Math.floor(scaled));
  const u = scaled - idx;

  const p0 = pts[Math.max(0, idx - 1)];
  const p1 = pts[idx];
  const p2 = pts[Math.min(n, idx + 1)];
  const p3 = pts[Math.min(n, idx + 2)];

  const u2 = u * u;
  const u3 = u2 * u;

  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * u +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3);
  const y =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * u +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3);

  const vx =
    0.5 *
    ((-p0[0] + p2[0]) +
      2 * (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u +
      3 * (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u2);
  const vy =
    0.5 *
    ((-p0[1] + p2[1]) +
      2 * (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u +
      3 * (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u2);

  return { x, y, vx, vy };
}

function SuitcaseProp({ open, isDark }: { open: boolean; isDark: boolean }) {
  const accent = isDark ? '#2BD9FE' : '#0C758C';
  const shellFill = isDark ? '#0F172A' : '#E2E8F0';
  const stroke = isDark ? '#94A3B8' : '#334155';

  return (
    <svg viewBox="0 0 56 56" className="h-12 w-12 overflow-visible drop-shadow-[0_6px_16px_rgba(43,217,254,0.38)]">
      {/* Handle */}
      <path d="M22 18 V12 H34 V18" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
      {/* Open lid OR closed lid */}
      {open ? (
        <path d="M10 21 L14 8 L46 8 L42 21 Z" fill={shellFill} stroke={accent} strokeWidth="1.5" />
      ) : (
        <rect x="9" y="18" width="38" height="7" rx="2.5" fill={shellFill} stroke={stroke} strokeWidth="1.5" />
      )}
      {/* Case body */}
      <rect x="8" y="21" width="40" height="24" rx="4" fill={shellFill} stroke={accent} strokeWidth="1.6" />
      <line x1="8" y1="30" x2="48" y2="30" stroke={stroke} strokeWidth="1.2" opacity="0.6" />
      <rect x="24" y="27" width="8" height="5" rx="1.5" fill={accent} />
      {open && (
        <g fill={accent} opacity="0.88">
          <circle cx="20" cy="17" r="2.2" />
          <circle cx="34" cy="16" r="1.8" />
        </g>
      )}
    </svg>
  );
}

function SuperheroRobot({ pose, isDark, isClone = false }: { pose: VisualPose; isDark: boolean; isClone?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const capeGradId = `cape-${uid}`;
  const metalGradId = `metal-${uid}`;

  const accent = isClone ? '#38BDF8' : isDark ? '#2BD9FE' : '#0C758C';
  const bodyStroke = isClone ? '#0284C7' : isDark ? '#CBD5E1' : '#334155';
  const visorFill = '#070E1D';

  // Horizontal Superman pulling pose (left for peel-left, mirrored right for unpeel-right)
  if (pose === 'superman-pull' || pose === 'superman-pull-right') {
    const mirrorRight = pose === 'superman-pull-right';
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-11 w-11 overflow-visible drop-shadow-[0_4px_12px_rgba(43,217,254,0.42)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={capeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2BD9FE" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id={metalGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isDark ? '#F1F5F9' : '#FFFFFF'} />
            <stop offset="100%" stopColor={isDark ? '#94A3B8' : '#CBD5E1'} />
          </linearGradient>
        </defs>

        <g transform={mirrorRight ? 'translate(64, 0) scale(-1, 1)' : undefined}>
          <path d="M29 26 L60 16 C54 25 56 34 61 42 L31 35 Z" fill={`url(#${capeGradId})`} opacity="0.95" />
          <path d="M47 36 L63 39 L48 41 Z" fill={accent} opacity="0.92" />
          <path d="M45 41 L59 44 L46 46 Z" fill={accent} opacity="0.72" />
          <rect x="40" y="34" width="10" height="5" rx="2.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" />
          <rect x="38" y="39.5" width="9" height="4.5" rx="2" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" />
          <g transform="rotate(-12 32 34)">
            <rect x="23" y="27" width="20" height="14" rx="5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
            <circle cx="32" cy="34" r="3" fill={visorFill} stroke={accent} strokeWidth="1.2" />
            <circle cx="32" cy="34" r="1.2" fill={accent} />
          </g>
          <path d="M24 31 L6 28" stroke={`url(#${metalGradId})`} strokeWidth="4.2" strokeLinecap="round" fill="none" />
          <circle cx="5" cy="28" r="2.6" fill={accent} />
          <path d="M38 33 L60 32" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="61" cy="32" r="2.3" fill={accent} />
          <g transform="rotate(-16 20 22)">
            <line x1="22" y1="13" x2="26" y2="8" stroke={bodyStroke} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="27" cy="7.5" r="2.2" fill={accent} />
            <rect x="10" y="13" width="21" height="14" rx="5.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
            <rect x="11.5" y="16" width="15" height="7.5" rx="3" fill={visorFill} />
            <path d="M14 18.5 L18 20.2 M14 21 L18 20.2" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="22.5" cy="19.8" r="1.4" fill={accent} />
          </g>
        </g>
      </svg>
    );
  }

  // Fully HORIZONTAL airborne Research Pull / Brace / Turbo-Push / Strain / Dual-Pull
  if (
    pose === 'h-pull-1hand' ||
    pose === 'h-pull-2hand-strain' ||
    pose === 'h-pull-left-2hand' ||
    pose === 'dual-pull-left' ||
    pose === 'h-push-brace' ||
    pose === 'h-push-turbo'
  ) {
    const faceRight =
      pose === 'h-pull-1hand' ||
      pose === 'h-pull-2hand-strain' ||
      pose === 'h-push-brace' ||
      pose === 'h-push-turbo';
    const isPushing = pose === 'h-push-brace' || pose === 'h-push-turbo';
    const isStrain = pose === 'h-pull-2hand-strain' || pose === 'h-pull-left-2hand' || pose === 'dual-pull-left';

    return (
      <svg
        viewBox="0 0 64 64"
        className="h-11 w-11 overflow-visible drop-shadow-[0_4px_12px_rgba(43,217,254,0.44)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={capeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2BD9FE" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id={metalGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isDark ? '#F1F5F9' : '#FFFFFF'} />
            <stop offset="100%" stopColor={isDark ? '#94A3B8' : '#CBD5E1'} />
          </linearGradient>
        </defs>

        <g transform={faceRight ? undefined : 'translate(64, 0) scale(-1, 1)'}>
          {/* Horizontal Turbo Plasma Jets firing horizontally backward from boots during push-turbo */}
          {pose === 'h-push-turbo' && (
            <g>
              <path d="M10 31 L-24 27 L8 36 Z" fill={accent} opacity="0.96" />
              <path d="M10 39 L-22 44 L8 42 Z" fill={accent} opacity="0.92" />
              <path d="M10 32 L-10 29 L8 35 Z" fill="#FFFFFF" opacity="0.9" />
            </g>
          )}

          {/* Horizontal cape streaming above horizontal body */}
          <path d="M36 27 L4 18 C11 26 11 33 6 39 L34 34 Z" fill={`url(#${capeGradId})`} opacity="0.95" />

          {/* Stretched horizontal legs */}
          <rect x="6" y="31" width="14" height="5" rx="2.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" />
          <rect x="8" y="37" width="13" height="5" rx="2.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" />

          {/* Horizontal torso */}
          <rect x="20" y="29" width="21" height="14" rx="5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
          <circle cx="31" cy="36" r="3" fill={visorFill} stroke={accent} strokeWidth="1.2" />
          <circle cx="31" cy="36" r="1.2" fill={accent} />

          {/* Horizontal arms: pushing right edge OR pulling back horizontally from left edge */}
          {isPushing ? (
            <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M40 32 L61 31" />
              <path d="M40 39 L61 39" />
              <circle cx="62" cy="31" r="2.3" fill={accent} stroke="none" />
              <circle cx="62" cy="39" r="2.3" fill={accent} stroke="none" />
            </g>
          ) : pose === 'h-pull-1hand' ? (
            <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M24 33 L3 34" />
              <circle cx="2" cy="34" r="2.3" fill={accent} stroke="none" />
              <path d="M39 36 L47 44" />
            </g>
          ) : (
            <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M24 31 L2 30" />
              <path d="M24 39 L2 39" />
              <circle cx="1.5" cy="30" r="2.3" fill={accent} stroke="none" />
              <circle cx="1.5" cy="39" r="2.3" fill={accent} stroke="none" />
            </g>
          )}

          {/* Head horizontally ahead of torso; tilts sharply upward/back chin-up during max effort strain */}
          <g transform={isStrain ? 'rotate(-36 47 26)' : 'rotate(8 47 26)'}>
            <line x1="48" y1="15" x2="50" y2="9" stroke={bodyStroke} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="50.5" cy="8.5" r="2.2" fill={accent} />
            <rect x="38" y="15" width="21" height="14" rx="5.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
            <rect x="43" y="18" width="14.5" height="7.5" rx="3" fill={visorFill} />
            <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" fill="none">
              <path d="M46 20.5 L49.5 21.8 L46 23.2" />
              <path d="M55 20.5 L51.5 21.8 L55 23.2" />
            </g>
            {isStrain && (
              <path
                d="M36 9 C36 9 39 12.5 39 14.2 A2 2 0 1 1 35 14.2 C35 12.5 36 9 36 9 Z"
                fill={accent}
                opacity="0.94"
              />
            )}
          </g>
        </g>
      </svg>
    );
  }

  // Smooth Slow Moonwalk Pose along the horizontal rail
  if (pose === 'moonwalk-lr' || pose === 'moonwalk-rl') {
    const mirrorRight = pose === 'moonwalk-rl';
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-11 w-11 overflow-visible drop-shadow-[0_4px_12px_rgba(43,217,254,0.4)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={capeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2BD9FE" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id={metalGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#F1F5F9' : '#FFFFFF'} />
            <stop offset="100%" stopColor={isDark ? '#94A3B8' : '#CBD5E1'} />
          </linearGradient>
          <style>{`
            @keyframes mwSlowA-${uid} {
              0%, 100% { transform: translate(-4.5px, 0px) rotate(14deg); }
              50% { transform: translate(6.5px, -2px) rotate(-16deg); }
            }
            @keyframes mwSlowB-${uid} {
              0%, 100% { transform: translate(6.5px, -2px) rotate(-16deg); }
              50% { transform: translate(-4.5px, 0px) rotate(14deg); }
            }
            .mw-slow-a-${uid} { transform-origin: 29px 43px; animation: mwSlowA-${uid} 0.84s ease-in-out infinite; }
            .mw-slow-b-${uid} { transform-origin: 35px 43px; animation: mwSlowB-${uid} 0.84s ease-in-out infinite; }
          `}</style>
        </defs>

        <g transform={mirrorRight ? 'translate(64, 0) scale(-1, 1)' : undefined}>
          <g stroke={accent} strokeWidth="1.5" strokeLinecap="round" opacity="0.8">
            <line x1="6" y1="54" x2="18" y2="54" />
            <line x1="2" y1="50.5" x2="11" y2="50.5" opacity="0.55" />
          </g>
          <path d="M35 28 L12 31 C15 39 17 45 24 48 L36 39 Z" fill={`url(#${capeGradId})`} opacity="0.92" />
          <g className={`mw-slow-a-${uid}`}>
            <rect x="25.5" y="42" width="5.5" height="10.5" rx="2.4" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" />
            <rect x="23" y="51" width="8.5" height="3.2" rx="1.3" fill={accent} />
          </g>
          <g className={`mw-slow-b-${uid}`}>
            <rect x="32.5" y="42" width="5.5" height="10.5" rx="2.4" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" />
            <rect x="30" y="51" width="8.5" height="3.2" rx="1.3" fill={accent} />
          </g>
          <g transform="rotate(-7 32 34)">
            <rect x="22" y="28" width="20" height="15" rx="5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
            <circle cx="30" cy="35" r="3" fill={visorFill} stroke={accent} strokeWidth="1.2" />
            <circle cx="30" cy="35" r="1.2" fill={accent} />
          </g>
          <path d="M23 32 Q16 38 19 42" stroke={`url(#${metalGradId})`} strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <path d="M40 31 L48 25" stroke={`url(#${metalGradId})`} strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <circle cx="49" cy="24.5" r="2.2" fill={accent} />
          <g transform="rotate(6 31 20)">
            <line x1="31" y1="11" x2="33" y2="6" stroke={bodyStroke} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="33.5" cy="5.5" r="2.2" fill={accent} />
            <rect x="20" y="11" width="22" height="15.5" rx="5.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
            <rect x="21.5" y="14.5" width="16.5" height="8" rx="3" fill={visorFill} />
            <path d="M24 18 Q26 15.8 28 18" stroke={accent} strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <path d="M31 18 Q33 15.8 35 18" stroke={accent} strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <path d="M27.5 20.5 Q30 22 32.5 20.5" stroke={accent} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          </g>
        </g>
      </svg>
    );
  }

  // Idle Header Fun Poses: Push-up & Yoga Lotus (distinct custom SVGs)
  if (pose === 'idle-pushup') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-11 w-11 overflow-visible drop-shadow-[0_4px_12px_rgba(43,217,254,0.34)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={capeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2BD9FE" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id={metalGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#F1F5F9' : '#FFFFFF'} />
            <stop offset="100%" stopColor={isDark ? '#94A3B8' : '#CBD5E1'} />
          </linearGradient>
          <style>{`
            @keyframes pushPump-${uid} {
              0%, 100% { transform: translateY(0px) rotate(-14deg); }
              50% { transform: translateY(6.5px) rotate(-4deg); }
            }
            .push-body-${uid} { transform-origin: 14px 48px; animation: pushPump-${uid} 0.9s ease-in-out infinite; }
          `}</style>
        </defs>
        <line x1="6" y1="53" x2="58" y2="53" stroke={accent} strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
        {/* Braced arms */}
        <path d="M44 52 L44 37" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" />
        <path d="M51 52 L50 38" stroke={`url(#${metalGradId})`} strokeWidth="3.6" strokeLinecap="round" />
        <g className={`push-body-${uid}`}>
          <path d="M36 33 L12 24 C17 29 19 35 16 40 L37 38 Z" fill={`url(#${capeGradId})`} opacity="0.88" />
          <rect x="8" y="42" width="12" height="5" rx="2.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" />
          <rect x="20" y="34" width="21" height="12" rx="4.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
          <circle cx="31" cy="40" r="2.6" fill={visorFill} stroke={accent} strokeWidth="1.1" />
          <rect x="38" y="21" width="19" height="14" rx="5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
          <rect x="42" y="24.5" width="12.5" height="6.5" rx="2.5" fill={visorFill} />
          <path d="M45 26.8 L48 27.8 L45 28.8" stroke={accent} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M52 26.8 L49 27.8 L52 28.8" stroke={accent} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M37 16 C37 16 39.5 19 39.5 20.4 A1.5 1.5 0 1 1 36.5 20.4 C36.5 19 37 16 37 16 Z" fill={accent} opacity="0.9" />
        </g>
      </svg>
    );
  }

  if (pose === 'idle-yoga') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="h-11 w-11 overflow-visible drop-shadow-[0_4px_12px_rgba(43,217,254,0.38)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={capeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2BD9FE" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id={metalGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#F1F5F9' : '#FFFFFF'} />
            <stop offset="100%" stopColor={isDark ? '#94A3B8' : '#CBD5E1'} />
          </linearGradient>
          <style>{`
            @keyframes zenPulse-${uid} {
              0%, 100% { transform: scale(0.95); opacity: 0.35; }
              50% { transform: scale(1.08); opacity: 0.68; }
            }
            .zen-aura-${uid} { transform-origin: 32px 34px; animation: zenPulse-${uid} 2.2s ease-in-out infinite; }
          `}</style>
        </defs>
        <circle cx="32" cy="34" r="24" fill="none" stroke={accent} strokeWidth="1.2" strokeDasharray="4 4" className={`zen-aura-${uid}`} />
        <path d="M22 30 L13 42 C18 47 46 47 51 42 L42 30 Z" fill={`url(#${capeGradId})`} opacity="0.86" />
        {/* Crossed lotus legs */}
        <path d="M23 44 Q14 48 24 51 L40 51 Q50 48 41 44" fill="none" stroke={`url(#${metalGradId})`} strokeWidth="5.2" strokeLinecap="round" />
        {/* Upright serene torso */}
        <rect x="21" y="29" width="22" height="16" rx="5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
        <circle cx="32" cy="37" r="3.4" fill={visorFill} stroke={accent} strokeWidth="1.3" />
        <circle cx="32" cy="37" r="1.4" fill={accent} />
        {/* Mudra arms resting on knees */}
        <path d="M21 32 Q14 39 17 47" stroke={`url(#${metalGradId})`} strokeWidth="3.8" strokeLinecap="round" fill="none" />
        <path d="M43 32 Q50 39 47 47" stroke={`url(#${metalGradId})`} strokeWidth="3.8" strokeLinecap="round" fill="none" />
        <circle cx="17" cy="47" r="2.2" fill={accent} />
        <circle cx="47" cy="47" r="2.2" fill={accent} />
        {/* Serene head */}
        <line x1="32" y1="12" x2="32" y2="7" stroke={bodyStroke} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="32" cy="6" r="2.3" fill={accent} />
        <rect x="20" y="12" width="24" height="16" rx="6" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
        <rect x="23" y="15.5" width="18" height="9" rx="3.5" fill={visorFill} />
        <path d="M25.5 20 Q28 22 30.5 20" stroke={accent} strokeWidth="1.6" strokeLinecap="round" fill="none" />
        <path d="M33.5 20 Q36 22 38.5 20" stroke={accent} strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  const isFlying =
    pose === 'fly-down' ||
    pose === 'fly-to-right' ||
    pose === 'fly-to-left' ||
    pose === 'fly-to-top' ||
    pose === 'fly-home' ||
    pose === 'fly-home-alt' ||
    pose === 'fly-home-zigzag' ||
    pose === 'smile-jump' ||
    pose === 'vault-left' ||
    pose === 'scenic-road';

  const isSad = pose === 'sad-pose';
  const isSmiling =
    pose === 'smile-happy' ||
    pose === 'smile-jump' ||
    pose === 'exp-perch-cheer' ||
    pose === 'contact-peekaboo' ||
    pose === 'idle-sit' ||
    pose === 'idle-stretch';
  const isSpray = pose === 'spray-paint' || pose === 'spray-clean';
  const isSprayGear = isSpray || pose === 'spray-move' || pose === 'spray-shake';

  const headTilt =
    pose === 'pull-2hand'
      ? 'rotate(-16 32 23)'
      : pose === 'stand-wait' || pose === 'think-pose'
        ? 'rotate(9 32 23)'
        : pose === 'idle-sleep'
          ? 'rotate(16 32 23)'
          : pose === 'push-down' || pose === 'push-turbo'
            ? 'rotate(14 32 23)'
            : isSad
              ? 'rotate(-10 32 23)'
              : 'rotate(0 32 23)';

  const bodyLean =
    pose === 'stand-wait'
      ? 'rotate(6 32 34)'
      : pose === 'idle-sleep'
        ? 'rotate(12 32 34)'
        : pose === 'idle-sit'
          ? 'translate(0, 4)'
          : pose === 'pull-1hand'
            ? 'rotate(-4 32 34)'
            : pose === 'push-down' || pose === 'push-turbo'
              ? 'rotate(8 32 34)'
              : pose === 'stomp-jump'
                ? 'rotate(-6 32 34)'
                : isSad
                  ? 'rotate(-6 32 34)'
                  : 'rotate(0 32 34)';

  const capePath = isFlying
    ? 'M23 30 L17 57 C25 53 39 53 47 57 L41 30 Z'
    : pose === 'push-turbo' || pose === 'stomp-jump'
      ? 'M21 29 L11 10 C22 14 42 14 53 10 L43 29 Z'
      : pose === 'pull-2hand'
        ? 'M23 28 L6 34 C9 42 12 50 18 53 L29 44 Z'
        : isSad
          ? 'M23 31 L14 46 C20 51 24 53 29 52 L31 44 Z'
          : 'M23 29 L11 36 C12 45 14 51 19 53 L27 45 Z';

  const mistFill = pose === 'spray-clean' ? '#FDE68A' : accent;

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-11 w-11 overflow-visible drop-shadow-[0_4px_12px_rgba(43,217,254,0.34)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={capeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2BD9FE" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={metalGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={isDark ? '#F1F5F9' : '#FFFFFF'} />
          <stop offset="100%" stopColor={isDark ? '#94A3B8' : '#CBD5E1'} />
        </linearGradient>
        <style>{`
          @keyframes sprayShake-${uid} {
            0%, 100% { transform: translateY(0px) rotate(-6deg); }
            50% { transform: translateY(-4px) rotate(8deg); }
          }
          @keyframes spraySweep-${uid} {
            0%, 100% { transform: rotate(-16deg) translate(0px, -2px); }
            50% { transform: rotate(15deg) translate(2px, 3px); }
          }
          @keyframes mistPulse-${uid} {
            0%, 100% { opacity: 0.24; transform: scale(0.92); }
            50% { opacity: 0.46; transform: scale(1.09); }
          }
          @keyframes zzzFloat-${uid} {
            0% { transform: translate(0px, 2px); opacity: 0; }
            35% { opacity: 0.9; }
            100% { transform: translate(5px, -11px); opacity: 0; }
          }
          .spray-shake-${uid} { transform-origin: 48px 30px; animation: sprayShake-${uid} 0.22s ease-in-out infinite; }
          .spray-arm-${uid} { transform-origin: 43px 32px; animation: spraySweep-${uid} 0.32s ease-in-out infinite; }
          .spray-mist-${uid} { transform-origin: 58px 20px; animation: mistPulse-${uid} 0.32s ease-in-out infinite; }
          .zzz-a-${uid} { animation: zzzFloat-${uid} 1.9s ease-out infinite; }
          .zzz-b-${uid} { animation: zzzFloat-${uid} 1.9s ease-out 0.9s infinite; }
        `}</style>
      </defs>

      <g transform={bodyLean}>
        <path
          d={capePath}
          fill={`url(#${capeGradId})`}
          opacity={isSad ? 0.72 : 0.92}
          className="transition-all duration-150"
        />

        {isFlying && (
          <g opacity="0.92">
            <path d="M25 51 L27 65 L30 51 Z" fill={accent} />
            <path d="M34 51 L37 65 L39 51 Z" fill={accent} />
          </g>
        )}

        {pose === 'push-turbo' && (
          <g>
            <path d="M16 30 L10 -8 L22 25 Z" fill={accent} opacity="0.95" />
            <path d="M48 30 L54 -8 L42 25 Z" fill={accent} opacity="0.95" />
            <path d="M16.5 27 L12.5 2 L20 24 Z" fill="#FFFFFF" opacity="0.88" />
            <path d="M47.5 27 L51.5 2 L44 24 Z" fill="#FFFFFF" opacity="0.88" />
            <circle cx="19" cy="28" r="2.6" fill={accent} />
            <circle cx="45" cy="28" r="2.6" fill={accent} />
          </g>
        )}

        {pose === 'clone-hug' && (
          <g fill={accent}>
            <circle cx="32" cy="-2" r="2.5" opacity="0.9" />
            <path d="M27 2 L32 -4 L37 2" stroke={accent} strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </g>
        )}

        {/* Thinking thought bubbles above head */}
        {pose === 'think-pose' && (
          <g fill={accent}>
            <circle cx="46" cy="10" r="1.6" opacity="0.7" />
            <circle cx="51" cy="5" r="2.4" opacity="0.85" />
            <circle cx="57" cy="-1" r="3.4" opacity="0.95" />
          </g>
        )}

        {/* Sleeping floating Zzz */}
        {pose === 'idle-sleep' && (
          <g fill={accent} fontFamily="monospace" fontWeight="bold" fontSize="8">
            <text x="45" y="10" className={`zzz-a-${uid}`}>z</text>
            <text x="51" y="4" className={`zzz-b-${uid}`}>Z</text>
          </g>
        )}

        {pose === 'idle-sit' ? (
          <g>
            <rect x="23" y="42" width="12" height="5.5" rx="2.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" transform="rotate(-14 28 45)" />
            <rect x="33" y="42" width="12" height="5.5" rx="2.5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1" transform="rotate(-14 38 45)" />
          </g>
        ) : (
          <>
            <rect
              x={pose === 'stomp-jump' ? 23 : isFlying ? 25 : 24}
              y={pose === 'stomp-jump' ? 45 : 43}
              width={pose === 'stomp-jump' ? 6.5 : 5.5}
              height={pose === 'stomp-jump' ? 10 : 9}
              rx="2.5"
              fill={`url(#${metalGradId})`}
              stroke={bodyStroke}
              strokeWidth="1"
            />
            <rect
              x={pose === 'stomp-jump' ? 34.5 : isFlying ? 33.5 : 34}
              y={pose === 'stomp-jump' ? 45 : 43}
              width={pose === 'stomp-jump' ? 6.5 : 5.5}
              height={pose === 'stomp-jump' ? 10 : 9}
              rx="2.5"
              fill={`url(#${metalGradId})`}
              stroke={bodyStroke}
              strokeWidth="1"
            />
          </>
        )}

        {pose === 'stomp-jump' && (
          <g fill={accent} opacity="0.9">
            <rect x="22" y="53.5" width="8.5" height="3" rx="1.2" />
            <rect x="33.5" y="53.5" width="8.5" height="3" rx="1.2" />
          </g>
        )}

        <rect x="21" y="29" width="22" height="16" rx="5" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
        <circle cx="32" cy="37" r="3.4" fill={visorFill} stroke={accent} strokeWidth="1.3" />
        <circle cx="32" cy="37" r="1.4" fill={accent} />

        {isFlying && (
          <g>
            <path d="M40 31 L44 3" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="44" cy="2" r="2.4" fill={accent} />
          </g>
        )}

        <g transform={headTilt}>
          <line
            x1="32"
            y1="12"
            x2={isSad ? 27 : 32}
            y2={isSad ? 9 : 7}
            stroke={bodyStroke}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx={isSad ? 26.5 : 32} cy={isSad ? 8.5 : 6} r="2.3" fill={accent} />

          <rect x="20" y="12" width="24" height="16" rx="6" fill={`url(#${metalGradId})`} stroke={bodyStroke} strokeWidth="1.2" />
          <rect x="23" y="15.5" width="18" height="9" rx="3.5" fill={visorFill} />

          {(pose === 'home' || pose === 'suitcase-swap' || pose === 'stand-up-ready') && (
            <g fill={accent}>
              <circle cx="28" cy="20" r="1.8" />
              <circle cx="36" cy="20" r="1.8" />
            </g>
          )}
          {pose === 'idle-sleep' && (
            <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" fill="none">
              <path d="M25.5 20.4 Q28 22.4 30.5 20.4" />
              <path d="M33.5 20.4 Q36 22.4 38.5 20.4" />
            </g>
          )}
          {(pose === 'think-pose' || pose === 'spray-move' || pose === 'spray-shake') && (
            <g fill={accent}>
              <circle cx="28" cy="18.6" r="1.8" />
              <circle cx="36" cy="18.6" r="1.8" />
              <line x1="29" y1="22.5" x2="35" y2="22.5" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
            </g>
          )}
          {pose === 'snap-magic' && (
            <g stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none">
              <path d="M25.5 19.6 Q28 16.8 30.5 19.6" />
              <circle cx="36" cy="20" r="2.0" fill={accent} stroke="none" />
            </g>
          )}
          {isSpray && (
            <g stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none">
              <circle cx="28" cy="20" r="1.8" fill={accent} stroke="none" />
              <path d="M33.5 19.6 Q36 16.8 38.5 19.6" />
            </g>
          )}
          {pose === 'stand-wait' && (
            <g fill={accent}>
              <circle cx="28" cy="20.5" r="2.0" />
              <circle cx="36" cy="20.5" r="2.0" />
            </g>
          )}
          {isSmiling && (
            <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" fill="none">
              <path d="M25.5 19.6 Q28 16.8 30.5 19.6" />
              <path d="M33.5 19.6 Q36 16.8 38.5 19.6" />
              <path d="M28.5 22.3 Q32 24.4 35.5 22.3" />
              {(pose === 'exp-perch-cheer' || pose === 'contact-peekaboo') && (
                <>
                  <path d="M51 11 Q54 14 52 17" strokeWidth="1.3" opacity="0.8" />
                  <path d="M54 9 Q58 14 55 19" strokeWidth="1.2" opacity="0.55" />
                </>
              )}
            </g>
          )}
          {pose === 'jutsu-sign' && (
            <g stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none">
              <line x1="25.5" y1="19.5" x2="30" y2="20.2" />
              <line x1="38.5" y1="19.5" x2="34" y2="20.2" />
              <circle cx="32" cy="6" r="4" strokeWidth="1.2" opacity="0.8" />
            </g>
          )}
          {pose === 'clone-hug' && (
            <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" fill="none">
              <path d="M25.5 20.5 Q28 17.6 30.5 20.5" />
              <path d="M33.5 20.5 Q36 17.6 38.5 20.5" />
            </g>
          )}
          {isSad && (
            <g stroke={accent} strokeWidth="1.6" strokeLinecap="round" fill="none">
              <path d="M25.5 18.8 Q28 21 30.5 18.8" />
              <path d="M33.5 18.8 Q36 21 38.5 18.8" />
              <path d="M29 23.2 Q32 21.4 35 23.2" />
            </g>
          )}
          {isFlying && !isSmiling && !isSad && (
            <g fill={accent}>
              <rect x="25.5" y="19" width="4.5" height="2" rx="1" />
              <rect x="34" y="19" width="4.5" height="2" rx="1" />
            </g>
          )}
          {pose === 'pull-1hand' && (
            <g>
              <circle cx="28" cy="20" r="2.2" fill="none" stroke={accent} strokeWidth="1.4" />
              <circle cx="36" cy="20" r="2.2" fill="none" stroke={accent} strokeWidth="1.4" />
              <path d="M47 7 L49 12 M47 15 v1" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            </g>
          )}
          {(pose === 'pull-2hand' || pose === 'push-turbo' || pose === 'push-down' || pose === 'stomp-jump') && (
            <g stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none">
              <path d="M26 18 L29.5 20 L26 22" />
              <path d="M38 18 L34.5 20 L38 22" />
              {pose === 'pull-2hand' && (
                <path
                  d="M46 11 C46 11 49 14.5 49 16.2 A2 2 0 1 1 45 16.2 C45 14.5 46 11 46 11 Z"
                  fill={accent}
                  stroke="none"
                  opacity="0.92"
                />
              )}
            </g>
          )}
          {pose === 'wipe' && (
            <g stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none">
              <path d="M25.5 21 Q28 17.8 30.5 21" />
              <path d="M33.5 21 Q36 17.8 38.5 21" />
              <circle cx="48" cy="14" r="1.6" fill={accent} stroke="none" opacity="0.85" />
            </g>
          )}
          {(pose === 'wave' || pose === 'wipe-wave') && (
            <g stroke={accent} strokeWidth="1.7" strokeLinecap="round" fill="none">
              <path d="M25.5 20.8 Q28 17.6 30.5 20.8" />
              <path d="M33.5 20.8 Q36 17.6 38.5 20.8" />
              <path d="M51 11 Q54 14 52 17" strokeWidth="1.3" opacity="0.8" />
              <path d="M54 9 Q58 14 55 19" strokeWidth="1.2" opacity="0.55" />
            </g>
          )}
        </g>

        {/* Arm variations */}
        {isSprayGear ? (
          <g>
            <path d="M21 33 Q16 39 19 43" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
            {pose === 'spray-move' ? (
              <g>
                <path d="M43 32 L51 37" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
                <rect x="49" y="34" width="6" height="10" rx="2" fill={accent} stroke={bodyStroke} strokeWidth="1" />
                <rect x="51" y="31.5" width="2.5" height="3" fill="#FFFFFF" />
              </g>
            ) : pose === 'spray-shake' ? (
              <g className={`spray-shake-${uid}`}>
                <path d="M43 32 L52 28" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
                <rect x="50" y="21" width="6" height="10" rx="2" fill={accent} stroke={bodyStroke} strokeWidth="1" />
                <rect x="52" y="18.5" width="2.5" height="3" fill="#FFFFFF" />
                <path d="M59 19 Q62 24 59 29" stroke={accent} strokeWidth="1.4" fill="none" strokeLinecap="round" />
                <path d="M46 19 Q43 24 46 29" stroke={accent} strokeWidth="1.4" fill="none" strokeLinecap="round" />
              </g>
            ) : (
              <g className={`spray-arm-${uid}`}>
                <path d="M43 32 L55 27" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
                <rect x="54" y="21" width="6" height="10" rx="2" fill={mistFill} stroke={bodyStroke} strokeWidth="1" />
                <rect x="56" y="18.5" width="2.5" height="3" fill="#FFFFFF" />
                <g className={`spray-mist-${uid}`}>
                  <path d="M58 19 L88 5 L90 32 Z" fill={mistFill} opacity="0.34" />
                  <circle cx="71" cy="15" r="2.2" fill={mistFill} opacity="0.72" />
                  <circle cx="79" cy="22" r="2.6" fill={mistFill} opacity="0.58" />
                  <circle cx="77" cy="10" r="1.9" fill={mistFill} opacity="0.62" />
                </g>
              </g>
            )}
          </g>
        ) : pose === 'idle-stretch' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 31 Q14 19 17 11" />
            <path d="M43 31 Q50 19 47 11" />
            <circle cx="17" cy="10" r="2.2" fill={accent} stroke="none" />
            <circle cx="47" cy="10" r="2.2" fill={accent} stroke="none" />
          </g>
        ) : pose === 'think-pose' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 Q17 39 20 43" />
            <path d="M43 32 Q47 26 36 27" />
          </g>
        ) : pose === 'snap-magic' ? (
          <g>
            <path d="M21 33 Q17 39 20 43" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M43 32 L54 22" stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="55" cy="21" r="2.5" fill="#FDE68A" />
            <path d="M55 14 V17 M61 21 H58 M59 16 L57 18" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        ) : pose === 'suitcase-swap' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 L15 44" />
            <path d="M43 33 L49 44" />
          </g>
        ) : pose === 'stand-wait' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 L24 51" />
            <path d="M43 33 L40 51" />
            <circle cx="32" cy="53" r="2.2" fill={accent} stroke="none" />
          </g>
        ) : pose === 'smile-happy' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 31 Q13 21 15 14" />
            <path d="M43 31 Q51 21 49 14" />
            <circle cx="15" cy="13" r="2.1" fill={accent} stroke="none" />
            <circle cx="49" cy="13" r="2.1" fill={accent} stroke="none" />
          </g>
        ) : pose === 'jutsu-sign' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="3.8" strokeLinecap="round" fill="none">
            <path d="M21 33 L30 29" />
            <path d="M43 33 L34 29" />
            <line x1="30" y1="26" x2="34" y2="31" stroke={accent} strokeWidth="2.2" />
            <line x1="34" y1="26" x2="30" y2="31" stroke={accent} strokeWidth="2.2" />
          </g>
        ) : pose === 'clone-hug' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 Q12 31 10 35" />
            <path d="M43 33 Q52 31 54 35" />
          </g>
        ) : pose === 'exp-perch-cheer' || pose === 'contact-peekaboo' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 Q16 39 19 43" />
            <path d="M43 32 Q51 21 49 12" />
            <circle cx="49" cy="11" r="2.4" fill={accent} stroke="none" />
          </g>
        ) : isSad ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="3.8" strokeLinecap="round" fill="none">
            <path d="M21 34 Q16 44 19 49" />
            <path d="M43 34 Q48 44 45 49" />
          </g>
        ) : pose === 'pull-1hand' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 32 Q15 36 20 40" />
            <path d="M43 32 L41 55" />
            <circle cx="41" cy="56" r="2.2" fill={accent} stroke="none" />
          </g>
        ) : pose === 'pull-2hand' || pose === 'push-down' || pose === 'push-turbo' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 L24 55" />
            <path d="M43 33 L40 55" />
            <circle cx="24" cy="56" r="2.2" fill={accent} stroke="none" />
            <circle cx="40" cy="56" r="2.2" fill={accent} stroke="none" />
          </g>
        ) : pose === 'stomp-jump' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 32 L13 24" />
            <path d="M43 32 L51 24" />
          </g>
        ) : pose === 'wipe' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 Q17 39 20 43" />
            <path d="M43 32 Q49 20 35 14" />
          </g>
        ) : pose === 'wave' || pose === 'wipe-wave' ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 Q17 39 20 43" />
            <path d="M43 32 Q50 22 48 13" />
            <circle cx="48" cy="12" r="2.4" fill={accent} stroke="none" />
          </g>
        ) : isFlying ? (
          <g stroke={`url(#${metalGradId})`} strokeWidth="3.8" strokeLinecap="round" fill="none">
            <path d="M21 32 L18 45" />
          </g>
        ) : (
          <g stroke={`url(#${metalGradId})`} strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M21 33 Q16 39 19 44" />
            <path d="M43 33 Q48 39 45 44" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function HeroRobotCompanion() {
  const { activeChapter, jumpToChapter, motionEnabled, preloaderDone } = useActiveScene();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const carrierRef = useRef<HTMLDivElement | null>(null);
  const cloneCarrierRef = useRef<HTMLDivElement | null>(null);
  const suitcaseRef = useRef<HTMLDivElement | null>(null);
  const vWireRef = useRef<HTMLDivElement | null>(null);
  const hWireRef = useRef<HTMLDivElement | null>(null);
  const stompRingRef = useRef<HTMLDivElement | null>(null);
  const smokeCloudRef = useRef<HTMLDivElement | null>(null);
  const snapBurstRef = useRef<HTMLDivElement | null>(null);

  const [visualPose, setVisualPose] = useState<VisualPose>('home');
  const [visible, setVisible] = useState(false);
  const [cloneVisible, setCloneVisible] = useState(false);
  const [suitcaseVisible, setSuitcaseVisible] = useState(false);
  const [suitcaseOpen, setSuitcaseOpen] = useState(false);

  const poseRef = useRef<VisualPose>('home');
  const visibleRef = useRef(false);
  const cloneVisibleRef = useRef(false);
  const suitcaseVisRef = useRef(false);
  const suitcaseOpenRef = useRef(false);

  const kinRef = useRef({
    initialized: false,
    x: 0,
    y: 0,
    rot: 0,
    scale: 1,
  });

  const transitionOriginRef = useRef<{
    lastDirectorPose: DirectorPose;
    fromX: number;
    fromY: number;
    fromScale: number;
    lastStompPulse: number;
    ringStart: number;
    lastSmokePulse: number;
    smokeStart: number;
    smokeX: number;
    smokeY: number;
    lastSnapPulse: number;
    snapStart: number;
    snapX: number;
    snapY: number;
  }>({
    lastDirectorPose: 'home',
    fromX: 0,
    fromY: 0,
    fromScale: 1,
    lastStompPulse: 0,
    ringStart: 0,
    lastSmokePulse: 0,
    smokeStart: 0,
    smokeX: 0,
    smokeY: 0,
    lastSnapPulse: 0,
    snapStart: 0,
    snapX: 0,
    snapY: 0,
  });

  const sprayOriginRef = useRef<{ blockId: string | null; x: number; y: number }>({
    blockId: null,
    x: 0,
    y: 0,
  });

  const peekStateRef = useRef<{
    active: boolean;
    currentIdx: number;
    prevIdx: number;
    cycleStart: number;
    duration: number;
  }>({
    active: false,
    currentIdx: 0,
    prevIdx: 0,
    cycleStart: 0,
    duration: 2400,
  });

  const idleRef = useRef<{
    activity: 'stand' | 'sit' | 'sleep' | 'pushup' | 'yoga' | 'stretch';
    nextSwitchAt: number;
    lastNonStand: string;
  }>({
    activity: 'stand',
    nextSwitchAt: 0,
    lastNonStand: '',
  });

  const setPoseSafe = (next: VisualPose) => {
    if (poseRef.current !== next) {
      poseRef.current = next;
      setVisualPose(next);
    }
  };

  const setVisibleSafe = (next: boolean) => {
    if (visibleRef.current !== next) {
      visibleRef.current = next;
      setVisible(next);
    }
  };

  const setCloneVisibleSafe = (next: boolean) => {
    if (cloneVisibleRef.current !== next) {
      cloneVisibleRef.current = next;
      setCloneVisible(next);
    }
  };

  const setSuitcaseStateSafe = (vis: boolean, open: boolean) => {
    if (suitcaseVisRef.current !== vis) {
      suitcaseVisRef.current = vis;
      setSuitcaseVisible(vis);
    }
    if (suitcaseOpenRef.current !== open) {
      suitcaseOpenRef.current = open;
      setSuitcaseOpen(open);
    }
  };

  const hideWires = () => {
    if (vWireRef.current) {
      vWireRef.current.style.opacity = '0';
      vWireRef.current.style.height = '0px';
    }
    if (hWireRef.current) {
      hWireRef.current.style.opacity = '0';
      hWireRef.current.style.width = '0px';
    }
  };

  const showVerticalWire = (x: number, handsY: number, lipTop: number) => {
    if (hWireRef.current) {
      hWireRef.current.style.opacity = '0';
      hWireRef.current.style.width = '0px';
    }
    const wire = vWireRef.current;
    if (!wire) return;
    const h = Math.max(0, lipTop - handsY);
    if (h < 2) {
      wire.style.opacity = '0';
      wire.style.height = '0px';
      return;
    }
    wire.style.opacity = '1';
    wire.style.left = `${x}px`;
    wire.style.top = `${handsY}px`;
    wire.style.height = `${h}px`;
  };

  const showHorizontalWire = (startX: number, y: number, endX: number) => {
    if (vWireRef.current) {
      vWireRef.current.style.opacity = '0';
      vWireRef.current.style.height = '0px';
    }
    const wire = hWireRef.current;
    if (!wire) return;
    const left = Math.min(startX, endX);
    const w = Math.abs(endX - startX);
    if (w < 2) {
      wire.style.opacity = '0';
      wire.style.width = '0px';
      return;
    }
    wire.style.opacity = '1';
    wire.style.left = `${left}px`;
    wire.style.top = `${y}px`;
    wire.style.width = `${w}px`;
  };

  const applyKinematicTransform = (
    carrier: HTMLDivElement,
    tx: number,
    ty: number,
    tRot: number,
    tScale: number,
    damp: number
  ) => {
    const k = kinRef.current;
    if (!k.initialized) {
      k.initialized = true;
      k.x = tx;
      k.y = ty;
      k.rot = tRot;
      k.scale = tScale;
    } else if (damp >= 0.99) {
      k.x = tx;
      k.y = ty;
      k.rot = normalizeAngleDeg(tRot);
      k.scale = tScale;
    } else {
      k.x += (tx - k.x) * damp;
      k.y += (ty - k.y) * damp;
      k.rot = lerpAngleDeg(k.rot, tRot, Math.min(1, damp * 1.4));
      k.scale += (tScale - k.scale) * damp;
    }
    carrier.setAttribute('data-robot-rot', String(Math.round(k.rot)));
    carrier.style.transform = `translate3d(${k.x.toFixed(1)}px, ${k.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${k.rot.toFixed(1)}deg) scale(${k.scale.toFixed(3)})`;
    return k;
  };

  const handleNavigateNext = () => {
    const idx = GUIDE_ORDER.indexOf(activeChapter);
    const nextId = GUIDE_ORDER[(idx + 1) % GUIDE_ORDER.length];
    jumpToChapter(nextId);
  };

  useEffect(() => {
    if (!preloaderDone) {
      setVisibleSafe(false);
      setCloneVisibleSafe(false);
      setSuitcaseStateSafe(false, false);
      hideWires();
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);

      const carrier = carrierRef.current;
      if (!carrier) {
        setVisibleSafe(false);
        setCloneVisibleSafe(false);
        setSuitcaseStateSafe(false, false);
        hideWires();
        return;
      }

      const winW = window.innerWidth;
      const winH = window.innerHeight;
      const isCompact = winW < 640;
      const homeScale = isCompact ? 0.9 : 1;
      const actionScale = isCompact ? 1.14 : 1.48;

      let homeX = 0;
      let homeY = 0;
      const desktopAnchorRect = document.getElementById('robot-home-anchor')?.getBoundingClientRect();
      const mobileAnchorRect = document.getElementById('robot-home-anchor-mobile')?.getBoundingClientRect();

      if (desktopAnchorRect && desktopAnchorRect.width > 0 && desktopAnchorRect.height > 0) {
        homeX = desktopAnchorRect.left + desktopAnchorRect.width / 2;
        homeY = desktopAnchorRect.top + desktopAnchorRect.height / 2;
      } else if (mobileAnchorRect && mobileAnchorRect.width > 0 && mobileAnchorRect.height > 0) {
        homeX = mobileAnchorRect.left + mobileAnchorRect.width / 2;
        homeY = mobileAnchorRect.top + mobileAnchorRect.height / 2;
      } else {
        const logoRect = document.getElementById('nav-logo-anchor')?.getBoundingClientRect();
        if (!logoRect || logoRect.width <= 0) {
          setVisibleSafe(false);
          hideWires();
          return;
        }
        homeX = logoRect.right + (isCompact ? 28 : 44);
        homeY = logoRect.top + logoRect.height / 2;
      }

      setVisibleSafe(true);
      const vLip = document.getElementById('about-lift-lip');
      const hLip = document.getElementById('about-peel-lip');
      const rLip = document.getElementById('research-right-lip');
      const expLine = document.getElementById('exp-moonwalk-line');

      if (!motionEnabled || !vLip || !hLip) {
        setCloneVisibleSafe(false);
        setSuitcaseStateSafe(false, false);
        hideWires();
        carrier.style.zIndex = '50';
        setPoseSafe('home');
        applyKinematicTransform(carrier, homeX, homeY, 0, homeScale, 0.99);
        return;
      }

      const dPose = directorState.robotPose;
      const p = clamp(directorState.robotActionProgress, 0, 1);
      const tr = transitionOriginRef.current;

      // Tuck robot behind <main z-10> during Contact peek-a-boo or final arrival behind box
      carrier.style.zIndex =
        dPose === 'contact-peekaboo' || (dPose === 'scenic-road' && p > 0.86) ? '9' : '50';

      if (dPose !== 'contact-peekaboo') {
        peekStateRef.current.active = false;
      }

      if (tr.lastDirectorPose !== dPose) {
        tr.lastDirectorPose = dPose;
        tr.fromX = kinRef.current.initialized ? kinRef.current.x : homeX;
        tr.fromY = kinRef.current.initialized ? kinRef.current.y : homeY;
        tr.fromScale = kinRef.current.initialized ? kinRef.current.scale : 1;
      }

      // Stomp impact shockwave ring
      const lipTop = vLip.getBoundingClientRect().top;
      if (directorState.stompPulse !== tr.lastStompPulse) {
        tr.lastStompPulse = directorState.stompPulse;
        tr.ringStart = now;
      }
      if (stompRingRef.current) {
        const ringElapsed = now - tr.ringStart;
        if (tr.ringStart > 0 && ringElapsed < 360) {
          const rt = easeOutCubic(ringElapsed / 360);
          stompRingRef.current.style.opacity = `${(1 - rt) * 0.85}`;
          stompRingRef.current.style.left = `${winW / 2}px`;
          stompRingRef.current.style.top = `${lipTop}px`;
          stompRingRef.current.style.transform = `translate(-50%, -50%) scale(${0.4 + rt * 1.9})`;
        } else {
          stompRingRef.current.style.opacity = '0';
        }
      }

      // Shadow Clone POOF! smoke puff animation
      if (directorState.cloneSmokePulse !== tr.lastSmokePulse) {
        tr.lastSmokePulse = directorState.cloneSmokePulse;
        tr.smokeStart = now;
        tr.smokeX = clamp((kinRef.current.x || winW * 0.5) + 42, 48, winW - 48);
        tr.smokeY = (kinRef.current.y || winH * 0.52) - 4;
      }
      if (smokeCloudRef.current) {
        const sElapsed = now - tr.smokeStart;
        if (tr.smokeStart > 0 && sElapsed < 540) {
          const st = easeOutCubic(sElapsed / 540);
          smokeCloudRef.current.style.opacity = `${1 - st * st}`;
          smokeCloudRef.current.style.left = `${tr.smokeX}px`;
          smokeCloudRef.current.style.top = `${tr.smokeY}px`;
          smokeCloudRef.current.style.transform = `translate(-50%, -50%) scale(${0.5 + st * 1.5})`;
        } else {
          smokeCloudRef.current.style.opacity = '0';
        }
      }

      // Magic Snap starburst ring
      if (directorState.snapPulse !== tr.lastSnapPulse) {
        tr.lastSnapPulse = directorState.snapPulse;
        tr.snapStart = now;
        tr.snapX = clamp(kinRef.current.x || winW * 0.25, 48, winW - 48);
        tr.snapY = clamp((kinRef.current.y || winH * 0.45) - 10, 80, winH - 60);
      }
      if (snapBurstRef.current) {
        const snElapsed = now - tr.snapStart;
        if (tr.snapStart > 0 && snElapsed < 480) {
          const snt = easeOutCubic(snElapsed / 480);
          snapBurstRef.current.style.opacity = `${1 - snt}`;
          snapBurstRef.current.style.left = `${tr.snapX}px`;
          snapBurstRef.current.style.top = `${tr.snapY}px`;
          snapBurstRef.current.style.transform = `translate(-50%, -50%) scale(${0.35 + snt * 1.65}) rotate(${snt * 35}deg)`;
        } else {
          snapBurstRef.current.style.opacity = '0';
        }
      }

      setCloneVisibleSafe(directorState.cloneActive);
      setSuitcaseStateSafe(directorState.suitcaseVisible, directorState.suitcaseOpen);

      if (suitcaseRef.current && directorState.suitcaseVisible) {
        const suitX = isCompact ? 40 : Math.max(84, winW * 0.14);
        const suitY = isCompact ? winH - 76 : winH * 0.60;
        const suitScale = isCompact ? 0.95 : 1.25;
        suitcaseRef.current.style.transform = `translate3d(${suitX.toFixed(1)}px, ${suitY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${suitScale})`;
      }

      const midX = winW / 2;
      const midY = winH * 0.52;
      const lipX = hLip.getBoundingClientRect().left;
      const resEdgeX = rLip ? rLip.getBoundingClientRect().left : winW;
      const lineRect = expLine?.getBoundingClientRect();
      const lineLeftX = lineRect ? lineRect.left + 28 : Math.max(76, winW * 0.09);
      const lineRightX = lineRect ? lineRect.right - 28 : winW - Math.max(82, winW * 0.09);
      const lineBootY = lineRect && lineRect.top > 20 ? lineRect.top - 24 : winH * 0.28 - 24;

      if (dPose === 'fly-down') {
        hideWires();
        const t = easeInOutCubic(p);
        const suitTargetX = isCompact ? 40 : Math.max(84, winW * 0.14);
        const targetX =
          directorState.phase === 'auto-research-to-toolkit'
            ? midX
            : directorState.phase === 'auto-toolkit-to-edu'
              ? suitTargetX
              : midX;
        const targetY =
          directorState.phase === 'auto-research-to-toolkit' || directorState.phase === 'auto-toolkit-to-edu'
            ? winH * 0.48
            : lipTop - (isCompact ? 34 : 42);
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          tr.fromX + (targetX - tr.fromX) * 0.6,
          tr.fromY + 75,
          targetX,
          targetY - 180,
          targetX,
          targetY,
          t
        );
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.72 ? easeInOutCubic((t - 0.72) / 0.28) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (actionScale - tr.fromScale) * t;
        setPoseSafe('fly-down');
        applyKinematicTransform(carrier, bez.x, bez.y, rot, s, 0.99);
        return;
      }

      if (dPose === 'stand-wait') {
        const waitBob = Math.sin(now * 0.004) * 1.4;
        const y = lipTop - (isCompact ? 34 : 42) + waitBob;
        setPoseSafe('stand-wait');
        const k = applyKinematicTransform(carrier, midX, y, 0, actionScale, 0.28);
        showVerticalWire(k.x, k.y + (isCompact ? 18 : 23), lipTop);
        return;
      }

      if (dPose === 'pull-1hand') {
        const y = Math.max(lipTop - (isCompact ? 36 : 45), 96);
        setPoseSafe('pull-1hand');
        const k = applyKinematicTransform(carrier, midX, y, 0, actionScale, 0.26);
        showVerticalWire(k.x + (isCompact ? 7 : 9), k.y + (isCompact ? 19 : 24), lipTop);
        return;
      }

      if (dPose === 'pull-2hand') {
        const y = Math.max(lipTop - (isCompact ? 38 : 47), 96);
        const trembleX = Math.sin(now * 0.032) * 1.25;
        setPoseSafe('pull-2hand');
        const k = applyKinematicTransform(carrier, midX + trembleX, y, 0, actionScale, 0.26);
        showVerticalWire(k.x, k.y + (isCompact ? 19 : 24), lipTop);
        return;
      }

      if (dPose === 'fly-to-right') {
        hideWires();
        const t = easeInOutCubic(p);
        const targetX = directorState.phase === 'experience-active' ? lineRightX : winW - (isCompact ? 32 : 44);
        const targetY = directorState.phase === 'experience-active' ? lineBootY : midY;
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          tr.fromX + (targetX - tr.fromX) * 0.48,
          tr.fromY + 120,
          targetX - 115,
          targetY,
          targetX,
          targetY,
          t
        );
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.78 ? easeInOutCubic((t - 0.78) / 0.22) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (actionScale - tr.fromScale) * t;
        setPoseSafe('fly-to-right');
        applyKinematicTransform(carrier, bez.x, bez.y, rot, s, 0.99);
        return;
      }

      if (dPose === 'superman-pull') {
        const robotX = clamp(lipX - (isCompact ? 36 : 48), isCompact ? 34 : 56, winW - (isCompact ? 32 : 44));
        setPoseSafe('superman-pull');
        const k = applyKinematicTransform(carrier, robotX, midY, 0, actionScale, 0.36);
        showHorizontalWire(k.x + (isCompact ? 22 : 29), k.y, Math.min(lipX, winW));
        return;
      }

      if (dPose === 'fly-to-left') {
        hideWires();
        const t = easeInOutCubic(p);
        const targetX = clamp(resEdgeX + 46, isCompact ? 32 : 48, winW * 0.35);
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          tr.fromX + (targetX - tr.fromX) * 0.45,
          tr.fromY + 135,
          targetX + 125,
          midY,
          targetX,
          midY,
          t
        );
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.78 ? easeInOutCubic((t - 0.78) / 0.22) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (actionScale - tr.fromScale) * t;
        setPoseSafe('fly-to-left');
        applyKinematicTransform(carrier, bez.x, bez.y, rot, s, 0.99);
        return;
      }

      if (dPose === 'superman-pull-right') {
        const robotX = clamp(lipX + (isCompact ? 36 : 48), isCompact ? 32 : 54, winW - (isCompact ? 32 : 44));
        setPoseSafe('superman-pull-right');
        const k = applyKinematicTransform(carrier, robotX, midY, 0, actionScale, 0.36);
        showHorizontalWire(Math.max(0, lipX), k.y, k.x - (isCompact ? 22 : 29));
        return;
      }

      // Research Box Forward: horizontal airborne 1-hand -> horizontal chin-strain -> vault left -> brace -> turbo
      if (dPose === 'h-pull-1hand') {
        const robotX = clamp(resEdgeX + (isCompact ? 40 : 52), isCompact ? 34 : 56, winW - (isCompact ? 34 : 48));
        setPoseSafe('h-pull-1hand');
        const k = applyKinematicTransform(carrier, robotX, midY, 0, actionScale, 0.36);
        showHorizontalWire(Math.max(0, resEdgeX), k.y, k.x - (isCompact ? 22 : 28));
        return;
      }

      if (dPose === 'h-pull-2hand-strain') {
        const strainTrembleX = Math.sin(now * 0.042) * 1.8;
        const robotX = clamp(resEdgeX + (isCompact ? 42 : 54) + strainTrembleX, isCompact ? 34 : 56, winW - (isCompact ? 34 : 48));
        setPoseSafe('h-pull-2hand-strain');
        const k = applyKinematicTransform(carrier, robotX, midY, 0, actionScale, 0.38);
        showHorizontalWire(Math.max(0, resEdgeX), k.y, k.x - (isCompact ? 22 : 28));
        return;
      }

      if (dPose === 'vault-left') {
        hideWires();
        const t = easeInOutCubic(p);
        const targetX = clamp(resEdgeX - (isCompact ? 34 : 46), isCompact ? 32 : 46, winW - (isCompact ? 56 : 80));
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          (tr.fromX + targetX) * 0.5,
          midY - 110,
          targetX + 20,
          midY - 80,
          targetX,
          midY,
          t
        );
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.72 ? easeInOutCubic((t - 0.72) / 0.28) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        setPoseSafe('vault-left');
        applyKinematicTransform(carrier, bez.x, bez.y, rot, actionScale, 0.99);
        return;
      }

      if (dPose === 'h-push-brace') {
        hideWires();
        const trembleX = Math.sin(now * 0.045) * 1.3;
        const robotX = clamp(resEdgeX - (isCompact ? 34 : 44) + trembleX, isCompact ? 30 : 42, winW - (isCompact ? 34 : 48));
        setPoseSafe('h-push-brace');
        applyKinematicTransform(carrier, robotX, midY, 0, actionScale, 0.36);
        return;
      }

      if (dPose === 'h-push-turbo') {
        hideWires();
        const shudder = Math.sin(now * 0.05) * 1.4;
        const robotX = clamp(resEdgeX - (isCompact ? 32 : 42), isCompact ? 30 : 44, winW - (isCompact ? 34 : 46));
        setPoseSafe('h-push-turbo');
        applyKinematicTransform(carrier, robotX, midY + shudder, 0, actionScale + 0.04, 0.42);
        return;
      }

      // Research Box Reverse: solo horizontal pull -> Jutsu Sign -> Dual Pull -> Clone Hug
      if (dPose === 'h-pull-left-2hand') {
        const tremble = Math.sin(now * 0.038) * 1.5;
        const robotX = clamp(resEdgeX - (isCompact ? 40 : 54) + tremble, isCompact ? 34 : 54, winW - (isCompact ? 34 : 46));
        setPoseSafe('h-pull-left-2hand');
        const k = applyKinematicTransform(carrier, robotX, midY, 0, actionScale, 0.36);
        showHorizontalWire(k.x + (isCompact ? 22 : 28), k.y, Math.min(winW, resEdgeX));
        return;
      }

      if (dPose === 'jutsu-sign') {
        hideWires();
        const focusBob = Math.sin(now * 0.015) * 1.8;
        const robotX = clamp(resEdgeX - (isCompact ? 62 : 88), isCompact ? 44 : 64, winW - (isCompact ? 44 : 64));
        setPoseSafe('jutsu-sign');
        applyKinematicTransform(carrier, robotX, midY + focusBob, 0, actionScale, 0.28);
        return;
      }

      if (dPose === 'dual-pull-left') {
        const leadX = clamp(resEdgeX - (isCompact ? 40 : 52), isCompact ? 34 : 56, winW - (isCompact ? 34 : 46));
        setPoseSafe('dual-pull-left');
        const k = applyKinematicTransform(carrier, leadX, midY - 12, 0, actionScale, 0.36);
        showHorizontalWire(k.x + (isCompact ? 22 : 28), midY, Math.min(winW, resEdgeX));
        if (cloneCarrierRef.current) {
          const cx = clamp(leadX - (isCompact ? 34 : 44), isCompact ? 26 : 34, winW - (isCompact ? 54 : 76));
          const cy = midY + 24;
          cloneCarrierRef.current.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${actionScale})`;
        }
        return;
      }

      if (dPose === 'clone-hug') {
        hideWires();
        const t = easeOutCubic(p);
        const meetX = isCompact ? 56 : Math.max(88, winW * 0.09);
        const origX = tr.fromX + (meetX - 18 - tr.fromX) * t;
        const cloneTargetX = meetX + 18;
        setPoseSafe('clone-hug');
        applyKinematicTransform(carrier, origX, midY, 8 * t, actionScale, 0.99);
        if (cloneCarrierRef.current) {
          cloneCarrierRef.current.style.transform = `translate3d(${cloneTargetX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(-8 * t).toFixed(1)}deg) scale(${actionScale})`;
        }
        return;
      }

      // Toolkit / Education Suitcase + Think + Snap + Magic Spray Sweep
      if (dPose === 'think-pose') {
        hideWires();
        const bob = Math.sin(now * 0.004) * 2.5;
        setPoseSafe('think-pose');
        applyKinematicTransform(carrier, midX, winH * 0.44 + bob, 0, actionScale + 0.08, 0.28);
        return;
      }

      if (dPose === 'snap-magic') {
        hideWires();
        setPoseSafe('snap-magic');
        applyKinematicTransform(carrier, tr.fromX, tr.fromY, Math.sin(p * Math.PI) * 5, actionScale + 0.06, 0.28);
        return;
      }

      if (dPose === 'suitcase-swap') {
        hideWires();
        const suitX = isCompact ? 40 : Math.max(84, winW * 0.14);
        const suitY = isCompact ? winH - 76 : winH * 0.56;
        setPoseSafe('suitcase-swap');
        applyKinematicTransform(carrier, suitX + (isCompact ? 28 : 38), suitY - 12, -8, actionScale, 0.28);
        return;
      }

      // Human section-targeted spraying: glide to block -> shake can -> stationary multi-stop spray across text & pills
      if (
        dPose === 'spray-move' ||
        dPose === 'spray-shake' ||
        dPose === 'spray-paint' ||
        dPose === 'spray-clean'
      ) {
        hideWires();
        const blockId = directorState.sprayTargetBlockId;
        const localP = clamp(directorState.sprayBlockLocalP, 0, 1);

        if (sprayOriginRef.current.blockId !== blockId) {
          sprayOriginRef.current = {
            blockId,
            x: kinRef.current.initialized ? kinRef.current.x : winW * 0.14,
            y: kinRef.current.initialized ? kinRef.current.y : winH * 0.56,
          };
        }

        const blockEl = blockId ? document.querySelector(`[data-spray-block="${blockId}"]`) : null;
        const rect = blockEl?.getBoundingClientRect();
        const minXBound = isCompact ? 26 : 46;
        const maxXBound = winW - (isCompact ? 48 : 92);
        const sprayOff = isCompact ? 26 : 40;

        const stops3: Array<[number, number]> =
          rect && rect.width > 20
            ? [
                [
                  clamp(rect.left + Math.min(34, rect.width * 0.14) - sprayOff, minXBound, maxXBound),
                  clamp(rect.top + Math.max(20, rect.height * 0.30), 86, winH - 64),
                ],
                [
                  clamp(rect.left + rect.width * 0.46 - sprayOff, minXBound, maxXBound),
                  clamp(rect.top + rect.height * 0.44, 86, winH - 64),
                ],
                [
                  clamp(rect.left + Math.min(rect.width - 26, rect.width * 0.76) - sprayOff, minXBound, maxXBound),
                  clamp(rect.top + Math.min(rect.height - 14, rect.height * 0.68), 86, winH - 64),
                ],
              ]
            : [
                [winW * 0.28, winH * 0.36],
                [winW * 0.48, winH * 0.42],
                [winW * 0.66, winH * 0.48],
              ];

        const useFiveStops = Boolean(blockId?.startsWith('edu-') && blockId !== 'edu-header' && dPose === 'spray-paint');
        const stops: Array<[number, number]> = useFiveStops && rect && rect.width > 20
          ? [
              [
                clamp(rect.left + Math.min(32, rect.width * 0.12) - sprayOff, minXBound, maxXBound),
                clamp(rect.top + Math.max(18, rect.height * 0.26), 86, winH - 64),
              ],
              [
                clamp(rect.left + rect.width * 0.48 - sprayOff, minXBound, maxXBound),
                clamp(rect.top + Math.max(20, rect.height * 0.28), 86, winH - 64),
              ],
              [
                clamp(rect.left + rect.width * 0.78 - sprayOff, minXBound, maxXBound),
                clamp(rect.top + Math.max(22, rect.height * 0.32), 86, winH - 64),
              ],
              [
                clamp(rect.left + rect.width * 0.22 - sprayOff, minXBound, maxXBound),
                clamp(rect.top + Math.min(rect.height - 14, rect.height * 0.72), 86, winH - 64),
              ],
              [
                clamp(rect.left + rect.width * 0.68 - sprayOff, minXBound, maxXBound),
                clamp(rect.top + Math.min(rect.height - 12, rect.height * 0.74), 86, winH - 64),
              ],
            ]
          : stops3;

        let tx = stops[0][0];
        let ty = stops[0][1];
        let rot = 0;
        const moveEnd = blockId?.startsWith('edu-') ? 0.16 : 0.24;
        const shakeEnd = blockId?.startsWith('edu-') ? 0.26 : 0.36;

        if (dPose === 'spray-move') {
          const moveT = easeInOutCubic(clamp(localP / moveEnd, 0, 1));
          tx = sprayOriginRef.current.x + (stops[0][0] - sprayOriginRef.current.x) * moveT;
          ty = sprayOriginRef.current.y + (stops[0][1] - sprayOriginRef.current.y) * moveT;
          rot = (stops[0][0] - sprayOriginRef.current.x) * 0.04;
        } else if (dPose === 'spray-shake') {
          tx = stops[0][0];
          ty = stops[0][1] + Math.sin(now * 0.045) * 2.2;
          rot = Math.sin(now * 0.045) * 4;
        } else {
          const sp = clamp((localP - shakeEnd) / (1 - shakeEnd), 0, 1);
          const count = stops.length;
          const seg = sp * count;
          const sIdx = Math.min(count - 1, Math.floor(seg));
          const sub = seg - sIdx;
          const cur = stops[sIdx];
          const next = stops[Math.min(count - 1, sIdx + 1)];
          if (sub < 0.72 || sIdx === count - 1) {
            tx = cur[0];
            ty = cur[1];
            rot = Math.sin(now * 0.022) * 4;
          } else {
            const mt = easeInOutCubic((sub - 0.72) / 0.28);
            tx = cur[0] + (next[0] - cur[0]) * mt;
            ty = cur[1] + (next[1] - cur[1]) * mt;
            rot = cur[0] < next[0] ? 5 : -5;
          }
        }

        setPoseSafe(dPose);
        applyKinematicTransform(carrier, tx, ty, rot, actionScale + 0.02, dPose === 'spray-move' ? 0.32 : 0.36);
        return;
      }

      // Connect calm scenic curved road arrival toward #contact-message-box
      if (dPose === 'scenic-road') {
        hideWires();
        const t = easeInOutCubic(p);
        const boxEl = document.getElementById('contact-message-box');
        const boxRect = boxEl?.getBoundingClientRect();
        const destX =
          boxRect && boxRect.width > 0
            ? isCompact
              ? boxRect.right - 44
              : boxRect.right - 34
            : winW * 0.68;
        const destY = boxRect && boxRect.height > 0 ? boxRect.top + 34 : winH * 0.45;
        const sp = catmullRomSpline(
          [
            [tr.fromX, tr.fromY],
            [winW * 0.15, winH * 0.20],
            [winW * 0.12, winH * 0.56],
            [winW * 0.44, winH * 0.80],
            [winW * 0.86, winH * 0.66],
            [destX, destY],
          ],
          t
        );
        const pathRot = tangentHeadingDeg(sp.vx, sp.vy);
        const flare = t > 0.84 ? easeInOutCubic((t - 0.84) / 0.16) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const endScale = isCompact ? 1.05 : 1.28;
        const s = tr.fromScale + (endScale - tr.fromScale) * t;
        setPoseSafe('scenic-road');
        applyKinematicTransform(carrier, sp.x, sp.y, rot, s, 0.99);
        return;
      }

      // Continuous randomized corner/edge peek-a-boo hiding behind opaque #contact-message-box (z-[9])
      if (dPose === 'contact-peekaboo') {
        hideWires();
        const boxEl = document.getElementById('contact-message-box');
        const b = boxEl?.getBoundingClientRect();
        const narrowBox = isCompact || (b ? b.left < 36 : false);
        const spots =
          b && b.width > 40
            ? narrowBox
              ? [
                  { hx: b.right - 34, hy: b.top + 26, px: b.right - 14, py: b.top - 20, rot: 22 },
                  { hx: b.left + b.width * 0.5, hy: b.top + 24, px: b.left + b.width * 0.5, py: b.top - 22, rot: 0 },
                  { hx: b.left + 34, hy: b.top + 26, px: b.left + 14, py: b.top - 20, rot: -22 },
                  { hx: b.left + 36, hy: b.bottom - 26, px: b.left + 18, py: b.bottom + 20, rot: -155 },
                  { hx: b.right - 36, hy: b.bottom - 26, px: b.right - 18, py: b.bottom + 20, rot: 155 },
                ]
              : [
                  { hx: b.right - 28, hy: b.top + 28, px: b.right + 26, py: b.top - 22, rot: 38 },
                  { hx: b.left + 28, hy: b.top + b.height * 0.42, px: b.left - 28, py: b.top + b.height * 0.42, rot: -80 },
                  { hx: b.left + 28, hy: b.top + 28, px: b.left - 26, py: b.top - 22, rot: -38 },
                  { hx: b.right - 28, hy: b.top + b.height * 0.54, px: b.right + 28, py: b.top + b.height * 0.54, rot: 80 },
                  { hx: b.left + 28, hy: b.bottom - 28, px: b.left - 24, py: b.bottom + 22, rot: -135 },
                ]
            : [{ hx: winW * 0.7, hy: winH * 0.5, px: winW * 0.76, py: winH * 0.46, rot: 32 }];

        const pk = peekStateRef.current;
        if (!pk.active) {
          pk.active = true;
          pk.currentIdx = Math.floor(Math.random() * spots.length);
          pk.prevIdx = pk.currentIdx;
          pk.cycleStart = now;
          pk.duration = 2100 + Math.floor(Math.random() * 1100);
        } else if (now - pk.cycleStart >= pk.duration) {
          pk.prevIdx = pk.currentIdx;
          let nextIdx = pk.currentIdx;
          if (spots.length > 1) {
            nextIdx = (pk.currentIdx + 1 + Math.floor(Math.random() * (spots.length - 1))) % spots.length;
          }
          pk.currentIdx = nextIdx;
          pk.cycleStart = now;
          pk.duration = 2100 + Math.floor(Math.random() * 1100);
        }

        const spot = spots[pk.currentIdx % spots.length];
        const prevSpot = spots[pk.prevIdx % spots.length];
        const local = clamp((now - pk.cycleStart) / pk.duration, 0, 1);

        let x = spot.hx;
        let y = spot.hy;
        let rot = spot.rot;
        if (local < 0.18) {
          const moveT = easeInOutCubic(local / 0.18);
          x = prevSpot.hx + (spot.hx - prevSpot.hx) * moveT;
          y = prevSpot.hy + (spot.hy - prevSpot.hy) * moveT;
          rot = 0;
        } else if (local < 0.38) {
          const outT = easeOutCubic((local - 0.18) / 0.20);
          x = spot.hx + (spot.px - spot.hx) * outT;
          y = spot.hy + (spot.py - spot.hy) * outT;
        } else if (local < 0.78) {
          x = spot.px;
          y = spot.py;
          rot = spot.rot + Math.sin(now * 0.015) * 6;
        } else {
          const inT = easeInOutCubic((local - 0.78) / 0.22);
          x = spot.px + (spot.hx - spot.px) * inT;
          y = spot.py + (spot.hy - spot.py) * inT;
        }
        setPoseSafe('contact-peekaboo');
        applyKinematicTransform(carrier, x, y, rot, isCompact ? 1.02 : 1.24, 0.99);
        return;
      }

      if (dPose === 'fly-to-top') {
        hideWires();
        const t = easeInOutCubic(p);
        const targetY = 76;
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          tr.fromX + (midX - tr.fromX) * 0.5,
          tr.fromY + 60,
          midX - 50,
          targetY - 20,
          midX,
          targetY,
          t
        );
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.72 ? easeInOutCubic((t - 0.72) / 0.28) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (actionScale - tr.fromScale) * t;
        setPoseSafe('fly-to-top');
        applyKinematicTransform(carrier, bez.x, bez.y, rot, s, 0.99);
        return;
      }

      if (dPose === 'push-down') {
        hideWires();
        const y = Math.max(76, lipTop - (isCompact ? 34 : 42));
        setPoseSafe('push-down');
        applyKinematicTransform(carrier, midX, y, 0, actionScale, 0.32);
        return;
      }

      if (dPose === 'push-turbo') {
        hideWires();
        const shudder = Math.sin(now * 0.045) * 1.4;
        const y = lipTop - (isCompact ? 34 : 42);
        setPoseSafe('push-turbo');
        applyKinematicTransform(carrier, midX + shudder, y, 0, actionScale + 0.04, 0.38);
        return;
      }

      if (dPose === 'stomp-jump') {
        hideWires();
        const hopY =
          p < 0.62
            ? -Math.sin((p / 0.62) * Math.PI) * (isCompact ? 46 : 62)
            : Math.sin(((p - 0.62) / 0.38) * Math.PI) * 4;
        const y = lipTop - (isCompact ? 34 : 42) + hopY;
        setPoseSafe('stomp-jump');
        applyKinematicTransform(carrier, midX, y, 0, actionScale, 0.99);
        return;
      }

      if (dPose === 'smile-happy') {
        hideWires();
        const joyBob = Math.sin(p * Math.PI * 3) * 4;
        const s = homeScale + 0.18 * easeOutCubic(p);
        setPoseSafe('smile-happy');
        applyKinematicTransform(carrier, homeX, homeY + 12 + joyBob, Math.sin(p * Math.PI * 2) * 7, s, 0.42);
        return;
      }

      if (dPose === 'smile-jump') {
        hideWires();
        const t = easeInOutCubic(p);
        const targetY = lineBootY;
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          Math.max(30, tr.fromX - (isCompact ? 48 : 110)),
          tr.fromY + 130,
          lineLeftX + 24,
          targetY - 180,
          lineLeftX,
          targetY,
          t
        );
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.76 ? easeInOutCubic((t - 0.76) / 0.24) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (actionScale - tr.fromScale) * t;
        setPoseSafe('smile-jump');
        applyKinematicTransform(carrier, bez.x, bez.y, rot, s, 0.99);
        return;
      }

      if (dPose === 'moonwalk-lr') {
        hideWires();
        const t = easeInOutCubic(p);
        const curX = lineLeftX + (lineRightX - lineLeftX) * t;
        setPoseSafe('moonwalk-lr');
        applyKinematicTransform(carrier, curX, lineBootY, 0, actionScale, 0.99);
        return;
      }

      if (dPose === 'exp-perch-cheer') {
        hideWires();
        const cycle = (now % 1350) / 1350;
        const jumpHeight = cycle < 0.48 ? Math.sin((cycle / 0.48) * Math.PI) * 18 : 0;
        const waveRock = cycle >= 0.48 ? Math.sin(((cycle - 0.48) / 0.52) * Math.PI * 2) * 6 : 0;
        setPoseSafe('exp-perch-cheer');
        applyKinematicTransform(carrier, lineRightX, lineBootY - jumpHeight, waveRock, actionScale - 0.02, 0.38);
        return;
      }

      if (dPose === 'sad-pose') {
        hideWires();
        const droop = Math.sin(p * Math.PI) * 3;
        setPoseSafe('sad-pose');
        applyKinematicTransform(carrier, lineRightX, lineBootY + droop, -8, actionScale - 0.04, 0.35);
        return;
      }

      if (dPose === 'moonwalk-rl') {
        hideWires();
        const t = easeInOutCubic(p);
        const curX = lineRightX + (lineLeftX - lineRightX) * t;
        setPoseSafe('moonwalk-rl');
        applyKinematicTransform(carrier, curX, lineBootY, 0, actionScale, 0.99);
        return;
      }

      if (dPose === 'wipe-wave') {
        hideWires();
        const isAboutCelebrate = directorState.phase === 'about-active' && p < 0.52;
        setPoseSafe(isAboutCelebrate ? 'wipe' : 'wave');
        applyKinematicTransform(carrier, tr.fromX, tr.fromY, 0, actionScale, 0.28);
        return;
      }

      if (dPose === 'fly-home-zigzag') {
        hideWires();
        const t = easeInOutCubic(p);
        const q = quadSplineWaypoints(
          [
            [tr.fromX, tr.fromY],
            [winW * 0.40, winH * 0.64],
            [winW * 0.14, winH * 0.42],
            [winW * 0.46, winH * 0.22],
            [homeX, homeY],
          ],
          t
        );
        const pathRot = tangentHeadingDeg(q.vx, q.vy);
        const flare = t > 0.80 ? easeInOutCubic((t - 0.80) / 0.20) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (homeScale - tr.fromScale) * easeOutCubic(t);
        setPoseSafe('fly-home-zigzag');
        applyKinematicTransform(carrier, q.x, q.y, rot, s, 0.99);
        return;
      }

      if (dPose === 'fly-home') {
        hideWires();
        const t = easeInOutCubic(p);
        const loopOffset = tr.fromY > winH * 0.35 ? Math.sin(p * Math.PI * 2) * (isCompact ? 36 : 68) : 0;
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          tr.fromX - (isCompact ? 38 : 75),
          tr.fromY - 40,
          homeX + (isCompact ? 42 : 80),
          homeY + 115,
          homeX,
          homeY,
          t
        );
        const lx = bez.x + loopOffset;
        const ly = bez.y;
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.74 ? easeInOutCubic((t - 0.74) / 0.26) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (homeScale - tr.fromScale) * easeOutCubic(t);
        setPoseSafe('fly-home');
        applyKinematicTransform(carrier, lx, ly, rot, s, 0.99);
        return;
      }

      if (dPose === 'fly-home-alt') {
        hideWires();
        const t = easeInOutCubic(p);
        const bez = cubicBezier2D(
          tr.fromX,
          tr.fromY,
          winW * 0.80,
          winH * 0.78,
          winW * 0.84,
          homeY + 85,
          homeX,
          homeY,
          t
        );
        const pathRot = tangentHeadingDeg(bez.vx, bez.vy);
        const flare = t > 0.76 ? easeInOutCubic((t - 0.76) / 0.24) : 0;
        const rot = lerpAngleDeg(pathRot, 0, flare);
        const s = tr.fromScale + (homeScale - tr.fromScale) * easeOutCubic(t);
        setPoseSafe('fly-home-alt');
        applyKinematicTransform(carrier, bez.x, bez.y, rot, s, 0.99);
        return;
      }

      // Brief stand-up-at-attention beat before departing when transitioning from sit/sleep/pushup/yoga/stretch
      if (dPose === 'stand-up-ready') {
        hideWires();
        idleRef.current.activity = 'stand';
        directorState.robotIdleActivity = 'stand';
        idleRef.current.nextSwitchAt = now + 5000 + Math.random() * 3500;
        carrier.setAttribute('data-robot-idle-activity', 'stand');
        setPoseSafe('stand-up-ready');
        const hop = -Math.sin(p * Math.PI) * 5;
        applyKinematicTransform(carrier, homeX, homeY + hop, 0, homeScale + 0.04, 0.45);
        return;
      }

      // Resting idle on header perch — random playful actions between calm standing moments
      hideWires();
      const idl = idleRef.current;
      if (idl.nextSwitchAt === 0) {
        idl.nextSwitchAt = now + 4200 + Math.random() * 3400;
      } else if (now >= idl.nextSwitchAt) {
        if (idl.activity === 'stand') {
          const choices: Array<'sit' | 'sleep' | 'pushup' | 'yoga' | 'stretch'> = [
            'sit',
            'sleep',
            'pushup',
            'yoga',
            'stretch',
          ];
          const filtered = choices.filter((c) => c !== idl.lastNonStand);
          const pick = filtered[Math.floor(Math.random() * filtered.length)] ?? 'sit';
          idl.activity = pick;
          idl.lastNonStand = pick;
          idl.nextSwitchAt = now + 4800 + Math.random() * 3400;
        } else {
          idl.activity = 'stand';
          idl.nextSwitchAt = now + 3500 + Math.random() * 3200;
        }
      }
      directorState.robotIdleActivity = idl.activity;
      carrier.setAttribute('data-robot-idle-activity', idl.activity);

      const act = idl.activity;
      const idlePose: VisualPose =
        act === 'sit'
          ? 'idle-sit'
          : act === 'sleep'
            ? 'idle-sleep'
            : act === 'pushup'
              ? 'idle-pushup'
              : act === 'yoga'
                ? 'idle-yoga'
                : act === 'stretch'
                  ? 'idle-stretch'
                  : 'home';
      setPoseSafe(idlePose);

      const bob =
        act === 'yoga'
          ? -3 + Math.sin(now * 0.0026) * 3.5
          : act === 'pushup'
            ? 1
            : act === 'sit'
              ? 2
              : act === 'sleep'
                ? 2.5 + Math.sin(now * 0.0018) * 1.1
                : Math.sin(now * 0.0032) * 2.2;
      applyKinematicTransform(carrier, homeX, homeY + bob, 0, homeScale, 0.22);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [preloaderDone, motionEnabled]);

  const isInteractive = visualPose === 'home' || visualPose.startsWith('idle-');

  return (
    <>
      <div
        ref={vWireRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-b from-accent via-accent to-white opacity-0 shadow-[0_0_8px_rgba(43,217,254,0.85)]"
      />

      <div
        ref={hWireRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 h-[2px] -translate-y-1/2 rounded-full bg-gradient-to-r from-accent via-accent to-white opacity-0 shadow-[0_0_8px_rgba(43,217,254,0.85)]"
      />

      <div
        ref={stompRingRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 h-14 w-28 rounded-full border-2 border-accent opacity-0 shadow-[0_0_16px_rgba(43,217,254,0.85)]"
      />

      {/* POOF smoke cloud burst for Shadow Clone spawn & vanish */}
      <div
        ref={smokeCloudRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[52] flex h-24 w-24 items-center justify-center opacity-0"
      >
        <div className="h-16 w-16 rounded-full bg-accent/45 blur-md" />
        <div className="absolute h-10 w-10 -translate-x-3 -translate-y-2 rounded-full bg-white/75 blur-sm" />
        <div className="absolute h-10 w-10 translate-x-3 translate-y-2 rounded-full bg-accent/65 blur-sm" />
      </div>

      {/* Snap starburst ring when suitcase spawns or vanishes */}
      <div
        ref={snapBurstRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[52] h-16 w-16 rounded-full border-2 border-dashed border-amber-300 opacity-0 shadow-[0_0_18px_rgba(253,224,71,0.75)]"
      />

      {/* Summoned Magic Suitcase Prop */}
      <div
        ref={suitcaseRef}
        data-suitcase-visible={suitcaseVisible ? 'true' : 'false'}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[48] transition-opacity duration-300 ${
          suitcaseVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <SuitcaseProp open={suitcaseOpen} isDark={isDark} />
      </div>

      {/* Shadow Clone Robot Carrier */}
      <div
        ref={cloneCarrierRef}
        data-robot-clone={cloneVisible ? 'true' : 'false'}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-[49] transition-opacity duration-200 ${
          cloneVisible ? 'opacity-90' : 'opacity-0'
        }`}
        style={{ filter: 'drop-shadow(0 0 10px rgba(43, 217, 254, 0.85))' }}
      >
        <div className="flex h-11 w-11 items-center justify-center">
          <SuperheroRobot pose={visualPose} isDark={isDark} isClone />
        </div>
      </div>

      <div
        ref={carrierRef}
        data-robot-pose={visualPose}
        className={`fixed left-0 top-0 z-50 transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } ${isInteractive ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        {isInteractive ? (
          <button
            type="button"
            onClick={handleNavigateNext}
            title="Portfolio guide — click to jump to next section"
            aria-label="Scroll to next portfolio section"
            data-cursor="NEXT"
            className="flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <SuperheroRobot pose={visualPose} isDark={isDark} />
          </button>
        ) : (
          <div className="flex h-11 w-11 items-center justify-center">
            <SuperheroRobot pose={visualPose} isDark={isDark} />
          </div>
        )}
      </div>
    </>
  );
}
