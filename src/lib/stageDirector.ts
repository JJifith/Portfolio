import { motionValue } from 'framer-motion';
import type { ChapterId } from '../types/portfolio';

export type StagePhase =
  | 'hero-idle'
  | 'auto-descend'
  | 'hero-robot-ready'
  | 'auto-lift-up'
  | 'about-active'
  | 'auto-peel-left'
  | 'projects-active'
  | 'auto-projects-to-exp'
  | 'experience-active'
  | 'auto-exp-to-research'
  | 'research-active'
  | 'auto-research-to-toolkit'
  | 'toolkit-active'
  | 'auto-toolkit-to-research'
  | 'auto-toolkit-to-edu'
  | 'education-active'
  | 'auto-edu-to-toolkit'
  | 'auto-edu-to-contact'
  | 'contact-active'
  | 'auto-contact-to-edu'
  | 'auto-research-to-exp'
  | 'auto-exp-to-projects'
  | 'auto-unpeel-right'
  | 'auto-push-down';

export type RobotIdleActivity = 'stand' | 'sit' | 'sleep' | 'pushup' | 'yoga' | 'stretch';

export type RobotPose =
  | 'home'
  | 'stand-up-ready'
  | 'fly-down'
  | 'stand-wait'
  | 'pull-1hand'
  | 'pull-2hand'
  | 'fly-home'
  | 'wipe-wave'
  | 'fly-to-right'
  | 'superman-pull'
  | 'fly-to-left'
  | 'superman-pull-right'
  | 'fly-to-top'
  | 'push-down'
  | 'push-turbo'
  | 'stomp-jump'
  | 'fly-home-alt'
  | 'smile-happy'
  | 'smile-jump'
  | 'moonwalk-lr'
  | 'exp-perch-cheer'
  | 'sad-pose'
  | 'moonwalk-rl'
  | 'fly-home-zigzag'
  | 'h-pull-1hand'
  | 'h-pull-2hand-strain'
  | 'vault-left'
  | 'h-push-brace'
  | 'h-push-turbo'
  | 'h-pull-left-2hand'
  | 'jutsu-sign'
  | 'dual-pull-left'
  | 'clone-hug'
  | 'think-pose'
  | 'snap-magic'
  | 'spray-move'
  | 'spray-shake'
  | 'spray-paint'
  | 'spray-clean'
  | 'suitcase-swap'
  | 'scenic-road'
  | 'contact-peekaboo';

// Shared Framer Motion values read directly by pinned stage layers and portrait canvas
export const sheetYMV = motionValue(96);
export const sheetXMV = motionValue(0);
export const heroFadeMV = motionValue(1);
export const aboutTextMV = motionValue(0);
export const projectsFadeMV = motionValue(0);
export const projectsYMV = motionValue(0);
export const expRevealMV = motionValue(0);
export const expExitMV = motionValue(0);
export const expLineYMV = motionValue(86);
export const expLineOpMV = motionValue(0);
export const researchXMV = motionValue(-112);
export const researchRevealMV = motionValue(0);
export const researchLipOpMV = motionValue(0);
export const toolkitRevealMV = motionValue(0);
export const toolkitBlockMVs = [
  motionValue(0),
  motionValue(0),
  motionValue(0),
  motionValue(0),
  motionValue(0),
  motionValue(0),
];
export const eduRevealMV = motionValue(0);
export const eduBlockMVs = [
  motionValue(0),
  motionValue(0),
  motionValue(0),
  motionValue(0),
  motionValue(0),
  motionValue(0),
  motionValue(0),
];
export const contactRevealMV = motionValue(0);
export const spraySweepMV = motionValue(0);
export const peelLipOpMV = motionValue(0);
// -1 yields control back; 0..1 controls automated pixel assembly / dissolve
export const portraitOverrideMV = motionValue(0);

export interface StageDirectorState {
  phase: StagePhase;
  robotPose: RobotPose;
  robotIdleActivity: RobotIdleActivity;
  robotX: number;
  robotY: number;
  robotFacingDeg: number;
  robotActionProgress: number;
  stompPulse: number;
  stompIndex: number;
  cloneActive: boolean;
  cloneSmokePulse: number;
  suitcaseVisible: boolean;
  suitcaseOpen: boolean;
  snapPulse: number;
  sprayTargetBlockId: string | null;
  sprayBlockLocalP: number;
  isChoreographyActive: boolean;
  sheetY: number;
  sheetX: number;
  aboutRunwayPx: number;
  runRafId: number | null;
  returnRafId: number | null;
  portraitAutoRafId: number | null;
  aboutTextAutoRafId: number | null;
  scrollToY: ((y: number, immediate?: boolean) => void) | null;
  listeners: Set<() => void>;
}

export const directorState: StageDirectorState = {
  phase: 'hero-idle',
  robotPose: 'home',
  robotIdleActivity: 'stand',
  robotX: 0,
  robotY: 0,
  robotFacingDeg: 0,
  robotActionProgress: 0,
  stompPulse: 0,
  stompIndex: 0,
  cloneActive: false,
  cloneSmokePulse: 0,
  suitcaseVisible: false,
  suitcaseOpen: false,
  snapPulse: 0,
  sprayTargetBlockId: null,
  sprayBlockLocalP: 0,
  isChoreographyActive: false,
  sheetY: 96,
  sheetX: 0,
  aboutRunwayPx: 0,
  runRafId: null,
  returnRafId: null,
  portraitAutoRafId: null,
  aboutTextAutoRafId: null,
  scrollToY: null,
  listeners: new Set(),
};

export function notifyDirectorListeners() {
  directorState.listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  });
}

export function isAutoTransitionPhase(phase: StagePhase): boolean {
  return (
    phase === 'auto-descend' ||
    phase === 'auto-lift-up' ||
    phase === 'auto-peel-left' ||
    phase === 'auto-projects-to-exp' ||
    phase === 'auto-exp-to-research' ||
    phase === 'auto-research-to-toolkit' ||
    phase === 'auto-toolkit-to-research' ||
    phase === 'auto-toolkit-to-edu' ||
    phase === 'auto-edu-to-toolkit' ||
    phase === 'auto-edu-to-contact' ||
    phase === 'auto-contact-to-edu' ||
    phase === 'auto-research-to-exp' ||
    phase === 'auto-exp-to-projects' ||
    phase === 'auto-unpeel-right' ||
    phase === 'auto-push-down'
  );
}

export function syncSheetPosition(yPct: number, xPct: number) {
  directorState.sheetY = yPct;
  directorState.sheetX = xPct;
  sheetYMV.set(yPct);
  sheetXMV.set(xPct);
}

export function cancelActiveDirectorAnimations() {
  if (directorState.runRafId !== null) {
    cancelAnimationFrame(directorState.runRafId);
    directorState.runRafId = null;
  }
  if (directorState.returnRafId !== null) {
    cancelAnimationFrame(directorState.returnRafId);
    directorState.returnRafId = null;
  }
  if (directorState.portraitAutoRafId !== null) {
    cancelAnimationFrame(directorState.portraitAutoRafId);
    directorState.portraitAutoRafId = null;
  }
  if (directorState.aboutTextAutoRafId !== null) {
    cancelAnimationFrame(directorState.aboutTextAutoRafId);
    directorState.aboutTextAutoRafId = null;
  }
  directorState.cloneActive = false;
  directorState.suitcaseVisible = false;
  directorState.suitcaseOpen = false;
  directorState.sprayTargetBlockId = null;
  directorState.sprayBlockLocalP = 0;
}

export function setStagePhase(phase: StagePhase) {
  if (directorState.phase === phase) return;
  directorState.phase = phase;
  notifyDirectorListeners();
}

export function snapDirectorForChapter(chapter: ChapterId) {
  cancelActiveDirectorAnimations();
  directorState.isChoreographyActive = false;
  directorState.robotPose = 'home';
  directorState.robotIdleActivity = 'stand';
  directorState.robotFacingDeg = 0;
  directorState.robotActionProgress = 0;
  directorState.stompPulse = 0;
  directorState.stompIndex = 0;
  directorState.cloneActive = false;
  directorState.suitcaseVisible = false;
  directorState.suitcaseOpen = false;
  directorState.sprayTargetBlockId = null;
  directorState.sprayBlockLocalP = 0;

  // Baseline reset for layers above target
  syncSheetPosition(0, -112);
  heroFadeMV.set(0);
  aboutTextMV.set(0);
  projectsFadeMV.set(0);
  projectsYMV.set(-108);
  expRevealMV.set(0);
  expExitMV.set(0);
  expLineOpMV.set(0);
  expLineYMV.set(86);
  researchXMV.set(-112);
  researchRevealMV.set(0);
  researchLipOpMV.set(0);
  toolkitRevealMV.set(0);
  toolkitBlockMVs.forEach((mv) => mv.set(0));
  eduRevealMV.set(0);
  eduBlockMVs.forEach((mv) => mv.set(0));
  contactRevealMV.set(0);
  spraySweepMV.set(0);
  peelLipOpMV.set(0);
  portraitOverrideMV.set(0);

  if (chapter === 'identity') {
    syncSheetPosition(96, 0);
    heroFadeMV.set(1);
    projectsYMV.set(0);
    directorState.phase = 'hero-idle';
  } else if (chapter === 'about') {
    syncSheetPosition(0, 0);
    projectsYMV.set(0);
    aboutTextMV.set(1);
    portraitOverrideMV.set(1);
    directorState.phase = 'about-active';
  } else if (chapter === 'work') {
    projectsFadeMV.set(1);
    projectsYMV.set(0);
    directorState.phase = 'projects-active';
  } else if (chapter === 'experience') {
    expRevealMV.set(1);
    expLineOpMV.set(1);
    expLineYMV.set(28);
    directorState.robotPose = 'exp-perch-cheer';
    directorState.phase = 'experience-active';
  } else if (chapter === 'research') {
    researchXMV.set(0);
    researchRevealMV.set(1);
    directorState.phase = 'research-active';
  } else if (chapter === 'toolkit') {
    toolkitRevealMV.set(1);
    toolkitBlockMVs.forEach((mv) => mv.set(1));
    directorState.phase = 'toolkit-active';
  } else if (chapter === 'education') {
    eduRevealMV.set(1);
    eduBlockMVs.forEach((mv) => mv.set(1));
    directorState.phase = 'education-active';
  } else {
    contactRevealMV.set(1);
    directorState.robotPose = 'contact-peekaboo';
    directorState.phase = 'contact-active';
  }

  notifyDirectorListeners();
}
