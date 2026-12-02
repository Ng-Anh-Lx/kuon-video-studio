(function (root, factory) {
  const audioWaveform = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = audioWaveform;
  } else {
    root.VideoStudioAudioWaveform = audioWaveform;
  }
}(globalThis, function () {
  function buildPeaks(channels, barCount = 180) {
    if (!Array.isArray(channels) || channels.length === 0) {
      throw new TypeError('Waveform requires at least one audio channel.');
    }
    const frameCount = Math.max(...channels.map((channel) => channel?.length || 0));
    if (!frameCount) return [];
    const count = Math.max(1, Math.min(512, Math.floor(Number(barCount) || 180)));
    const peaks = new Array(count);
    for (let bar = 0; bar < count; bar++) {
      const start = Math.floor(bar * frameCount / count);
      const end = Math.max(start + 1, Math.floor((bar + 1) * frameCount / count));
      let peak = 0;
      for (const channel of channels) {
        const channelEnd = Math.min(end, channel?.length || 0);
        for (let index = start; index < channelEnd; index++) {
          peak = Math.max(peak, Math.abs(channel[index]));
        }
      }
      peaks[bar] = Math.min(1, peak);
    }
    return peaks;
  }

  return Object.freeze({ buildPeaks });
}));
