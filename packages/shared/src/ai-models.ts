export const DEFAULT_TUTOR_MODEL = 'nvidia/nemotron-3.5-super-vl-120b-a12b' as const;
export const DEFAULT_SCORER_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b' as const;

export const MODEL_DISPLAY_NAMES = {
  tutor: 'NVIDIA Nemotron 3.5 Super VL 120B A12B',
  scorer: 'NVIDIA Nemotron 3.5 Lightning 30B A3B',
} as const;

export const AI_MODEL_OPTIONS = {
  tutor: [{ id: DEFAULT_TUTOR_MODEL, label: MODEL_DISPLAY_NAMES.tutor }],
  scorer: [{ id: DEFAULT_SCORER_MODEL, label: MODEL_DISPLAY_NAMES.scorer }],
} as const;
