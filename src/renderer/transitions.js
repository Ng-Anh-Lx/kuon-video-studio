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
  const TYPES = Object.freeze(['fade', 'cut', 'cross-dissolve', 'zoom', 'slide', 'glitch']);

  function normalizeTransition(value) {
    return TYPES.includes(value) ? value : DEFAULT_TRANSITION;
  }

  function progress(elapsed, duration = TRANSITION_DURATION) {
    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : TRANSITION_DURATION;
    return Math.max(0, Math.min(1, (Number(elapsed) || 0) / safeDuration));
  }

  function frameState(type, elapsed, width, duration = TRANSITION_DURATION) {
    const normalized = normalizeTransition(type);
    const amount = progress(elapsed, duration);
    return {
      type: normalized,
      progress: amount,
      opacity: normalized === 'cross-dissolve' ? amount : 1,
      scale: normalized === 'zoom' ? 1.15 - amount * 0.15 : 1,
      translateX: normalized === 'slide' ? (1 - amount) * width : 0,
      glitchIntensity: normalized === 'glitch' ? (1 - amount) * width * 0.04 : 0
    };
  }

  function sceneOpacity(elapsed, duration, nextTransition, isLastScene, transitionIn) {
    const entering = normalizeTransition(transitionIn) === 'fade'
      ? progress(elapsed, FADE_DURATION)
      : 1;
    const shouldFadeOut = isLastScene || normalizeTransition(nextTransition) === 'fade';
    const exiting = shouldFadeOut
      ? progress(duration - elapsed, FADE_DURATION)
      : 1;
    return Math.min(entering, exiting);
  }

  return Object.freeze({
    DEFAULT_TRANSITION,
    TRANSITION_DURATION,
    TYPES,
    normalizeTransition,
    progress,
    frameState,
    sceneOpacity
  });
}));
