(function (root, factory) {
  const transitions = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = transitions;
  } else {
    root.VideoStudioTransitions = transitions;
  }
}(globalThis, function () {
  const TYPES = ['none', 'fade', 'zoom', 'slide', 'whip', 'blur', 'glitch'];
  const EASINGS = ['linear', 'ease-in', 'ease-out', 'ease-in-out'];
  const DIRECTIONS = ['left', 'right', 'up', 'down'];
  const clamp = (value, minimum, maximum, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
  };

  function normalizeTransition(transition = {}) {
    const type = TYPES.includes(transition?.type) ? transition.type : 'fade';
    const directionOptions = type === 'zoom' ? ['in', 'out'] : DIRECTIONS;
    const defaultDirection = type === 'zoom' || type === 'fade' || type === 'blur' ? 'in' : 'left';
    return {
      type,
      duration: clamp(transition?.duration, 0.1, 1.5, 0.35),
      easing: EASINGS.includes(transition?.easing) ? transition.easing : 'ease-in-out',
      direction: directionOptions.includes(transition?.direction) ? transition.direction : defaultDirection,
      intensity: clamp(transition?.intensity, 0.1, 1, type === 'fade' ? 1 : 0.5)
    };
  }

  function ease(value, easing) {
    const t = Math.min(1, Math.max(0, value));
    if (easing === 'ease-in') return t * t;
    if (easing === 'ease-out') return 1 - (1 - t) * (1 - t);
    if (easing === 'ease-in-out') return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    return t;
  }

  function evaluateTransition(input, elapsed, sceneDuration, width = 0, height = 0) {
    const transition = normalizeTransition(input);
    const state = {
      type: transition.type,
      phase: 'hold',
      progress: 1,
      alpha: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
      rotation: 0,
      blur: 0,
      glitch: 0
    };
    if (transition.type === 'none' || !(sceneDuration > 0)) return state;

    const duration = Math.min(transition.duration, sceneDuration / 2);
    const time = Math.max(0, Math.min(sceneDuration, Number(elapsed) || 0));
    if (time < duration) {
      state.phase = 'in';
      state.progress = ease(time / duration, transition.easing);
    } else if (time > sceneDuration - duration) {
      state.phase = 'out';
      state.progress = ease((sceneDuration - time) / duration, transition.easing);
    }

    const edge = 1 - state.progress;
    const exitSign = state.phase === 'out' ? -1 : 1;
    if (transition.type === 'fade') {
      state.alpha = 1 - (1 - state.progress) * transition.intensity;
    } else if (transition.type === 'zoom') {
      const startScale = transition.direction === 'in'
        ? 1 + 0.25 * transition.intensity
        : 1 - 0.25 * transition.intensity;
      state.scale = state.phase === 'out'
        ? 1 + (startScale - 1) * edge
        : startScale + (1 - startScale) * state.progress;
    } else if (transition.type === 'slide' || transition.type === 'whip') {
      const distance = Math.max(width, height) * transition.intensity;
      const vector = {
        left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1]
      }[transition.direction] || [-1, 0];
      state.translateX = vector[0] * distance * edge * exitSign;
      state.translateY = vector[1] * distance * edge * exitSign;
      if (transition.type === 'whip') {
        state.blur = 24 * transition.intensity * edge;
        state.rotation = vector[0] * 0.06 * transition.intensity * edge * exitSign;
      }
    } else if (transition.type === 'blur') {
      state.blur = 30 * transition.intensity * edge;
    } else if (transition.type === 'glitch' && edge > 0) {
      state.glitch = Math.sin(time * 90) * Math.max(width, height) * 0.015 * transition.intensity * edge;
      state.translateX = state.glitch;
    }
    return state;
  }

  return Object.freeze({ normalizeTransition, evaluateTransition });
}));
