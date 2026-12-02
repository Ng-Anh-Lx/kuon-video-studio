(function (root, factory) {
  const transitions = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = transitions;
  } else {
    root.VideoStudioTransitions = transitions;
  }
}(globalThis, function () {
  const DEFAULT_TRANSITION = 'fade';
  const TRANSITION_DURATION = 0.5;
  const FADE_DURATION = 0.35;
  const TYPES = Object.freeze(['none', 'fade', 'cut', 'cross-dissolve', 'zoom', 'slide', 'whip', 'blur', 'glitch']);
  const EASINGS = ['linear', 'ease-in', 'ease-out', 'ease-in-out'];
  const DIRECTIONS = ['left', 'right', 'up', 'down'];
  const clamp = (value, minimum, maximum, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
  };

  function normalizeTransition(input = {}) {
    const legacy = typeof input === 'string';
    const value = legacy ? { type: input } : input || {};
    const type = TYPES.includes(value.type) ? value.type : DEFAULT_TRANSITION;
    const directionOptions = type === 'zoom' ? ['in', 'out'] : DIRECTIONS;
    const defaultDirection = type === 'zoom' || type === 'fade' || type === 'blur' || type === 'cross-dissolve'
      ? 'in'
      : 'left';
    return {
      type,
      duration: clamp(value.duration, 0.1, 1.5, legacy ? TRANSITION_DURATION : 0.35),
      easing: EASINGS.includes(value.easing) ? value.easing : 'ease-in-out',
      direction: directionOptions.includes(value.direction) ? value.direction : defaultDirection,
      intensity: clamp(value.intensity, 0.1, 1, type === 'fade' || type === 'cross-dissolve' ? 1 : 0.5)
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
    if (transition.type === 'none' || transition.type === 'cut' || !(sceneDuration > 0)) return state;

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
    } else if (transition.type === 'cross-dissolve' && state.phase === 'in') {
      state.alpha = Math.pow(state.progress, 2 - transition.intensity);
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

  function progress(elapsed, duration = TRANSITION_DURATION) {
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : TRANSITION_DURATION;
    return Math.max(0, Math.min(1, (Number(elapsed) || 0) / safeDuration));
  }

  function frameState(input, elapsed, width, duration) {
    const config = normalizeTransition(input);
    const state = evaluateTransition({ ...config, duration: duration || config.duration }, elapsed, (duration || config.duration) * 2, width, width);
    return {
      type: config.type,
      progress: state.progress,
      opacity: state.alpha,
      scale: state.scale,
      translateX: state.translateX,
      glitchIntensity: state.glitch
    };
  }

  function sceneOpacity(elapsed, duration, nextTransition, isLastScene, transitionIn) {
    const entering = normalizeTransition(transitionIn).type === 'fade'
      ? progress(elapsed, FADE_DURATION)
      : 1;
    const shouldFadeOut = isLastScene || normalizeTransition(nextTransition).type === 'fade';
    const exiting = shouldFadeOut ? progress(duration - elapsed, FADE_DURATION) : 1;
    return Math.min(entering, exiting);
  }

  function drawCrossDissolve(context, outgoing, incoming, width, height, progress) {
    const alpha = Math.min(1, Math.max(0, Number(progress) || 0));
    context.clearRect(0, 0, width, height);
    if (outgoing) {
      context.drawImage(outgoing, 0, 0, width, height);
    } else {
      context.fillStyle = '#100e18';
      context.fillRect(0, 0, width, height);
    }
    context.save();
    context.globalAlpha = alpha;
    context.drawImage(incoming, 0, 0, width, height);
    context.restore();
  }

  return Object.freeze({
    DEFAULT_TRANSITION,
    TRANSITION_DURATION,
    TYPES,
    normalizeTransition,
    evaluateTransition,
    drawCrossDissolve,
    progress,
    frameState,
    sceneOpacity
  });
}));
