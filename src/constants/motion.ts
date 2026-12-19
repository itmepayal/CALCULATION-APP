import { Easing, ReduceMotion } from "react-native-reanimated";

export const MOTION = {
  // Press scales
  pressScale: 0.972,
  keyPressScale: 0.935,
  cardPressScale: 0.978,
  pillPressScale: 0.96,

  // Durations (ms) - crisp & responsive, never sluggish
  fastMs: 120,
  normalMs: 180,
  screenEnterMs: 190,
  screenExitMs: 150,
  tabEnterMs: 150,
  tabExitMs: 120,
  resultEnterMs: 180,
  modalEnterMs: 210,
  modalExitMs: 160,
  sheetEnterMs: 240,
  sheetExitMs: 180,
  staggerStepMs: 22,
  maxStaggerIndex: 6,

  // Legacy-compatible spring values
  spring: {
    friction: 7,
    tension: 320,
  },

  // Reanimated 4 spring presets
  springs: {
    snappy: {
      damping: 18,
      stiffness: 340,
      mass: 0.85,
      reduceMotion: ReduceMotion.System,
    },
    tactileKey: {
      damping: 16,
      stiffness: 420,
      mass: 0.75,
      reduceMotion: ReduceMotion.System,
    },
    gentle: {
      damping: 20,
      stiffness: 220,
      mass: 0.95,
      reduceMotion: ReduceMotion.System,
    },
    bouncy: {
      damping: 13,
      stiffness: 280,
      mass: 0.85,
      reduceMotion: ReduceMotion.System,
    },
    sheet: {
      damping: 24,
      stiffness: 290,
      mass: 0.95,
      reduceMotion: ReduceMotion.System,
    },
  },

  // Reanimated easing presets
  easing: {
    standard: Easing.bezier(0.2, 0.0, 0.0, 1.0),
    decelerate: Easing.out(Easing.cubic),
    accelerate: Easing.in(Easing.cubic),
  },

  // 3D-inspired depth constants (tasteful, GPU-friendly)
  depth3D: {
    pressTranslateY: 1.5,
    cardTranslateY: 2,
    perspective: 900,
    tiltDeg: 1.5,
  },
} as const;
