(function (root, factory) {
  const textLayout = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = textLayout;
  } else {
    root.VideoStudioTextLayout = textLayout;
  }
}(globalThis, function () {
  function textWidth(context, text, letterSpacing) {
    return context.measureText(text).width + Math.max(0, Array.from(text).length - 1) * letterSpacing;
  }

  function splitLongWord(context, word, maxWidth, letterSpacing) {
    const parts = [];
    let part = '';
    for (const character of Array.from(word)) {
      const candidate = part + character;
      if (part && textWidth(context, candidate, letterSpacing) > maxWidth) {
        parts.push(part);
        part = character;
      } else {
        part = candidate;
      }
    }
    if (part) parts.push(part);
    return parts;
  }

  function wrapLines(context, text, maxWidth, letterSpacing) {
    const lines = [];
    const paragraphs = String(text).replace(/\r\n?/g, '\n').split('\n');
    for (const paragraph of paragraphs) {
      const words = paragraph.trim().split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push('');
        continue;
      }

      let line = '';
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (textWidth(context, candidate, letterSpacing) <= maxWidth) {
          line = candidate;
          continue;
        }
        if (line) lines.push(line);
        const pieces = splitLongWord(context, word, maxWidth, letterSpacing);
        if (pieces.length > 1) {
          lines.push(...pieces.slice(0, -1));
          line = pieces[pieces.length - 1];
        } else {
          line = word;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function layoutText(context, text, options) {
    const {
      font, fontSize, x, baselineY, maxWidth, lineHeight, maxLines, letterSpacing = 0
    } = options;
    context.font = font;
    if ('letterSpacing' in context) context.letterSpacing = '0px';
    const lines = wrapLines(context, text, maxWidth, letterSpacing).slice(0, maxLines);
    return {
      font,
      fontSize,
      x,
      baselineY,
      maxWidth,
      lineHeight,
      letterSpacing,
      lines: lines.map((value, index) => ({ text: value, x, y: baselineY + index * lineHeight }))
    };
  }

  function layoutSceneText(context, scene, width, height, game = false) {
    const kickerText = String(scene.kicker || '').toUpperCase();
    let kickerFontSize = Math.round(width * .027);
    const kickerMaxWidth = width * .9;
    const kickerTextWidth = () => textWidth(context, kickerText, kickerFontSize * .19);
    context.font = `600 ${kickerFontSize}px "DM Sans", sans-serif`;
    while (kickerFontSize > Math.round(width * .015) && kickerTextWidth() > kickerMaxWidth) {
      kickerFontSize--;
      context.font = `600 ${kickerFontSize}px "DM Sans", sans-serif`;
    }
    const titleFontSize = Math.round(width * (game ? .072 : .078));
    const captionFontSize = Math.round(width * .031);
    const titleLineHeight = width * .09;
    const titleBaseline = height * .68;
    const title = layoutText(context, scene.title || '', {
      font: `600 ${titleFontSize}px "Space Grotesk", sans-serif`,
      fontSize: titleFontSize,
      x: width / 2,
      baselineY: titleBaseline,
      maxWidth: width * .82,
      lineHeight: titleLineHeight,
      maxLines: 3,
      letterSpacing: titleFontSize * -.045
    });
    const captionBaseline = Math.min(height * .85, titleBaseline + title.lines.length * titleLineHeight + width * .02);
    const kicker = layoutText(context, kickerText, {
      font: `600 ${kickerFontSize}px "DM Sans", sans-serif`,
      fontSize: kickerFontSize,
      x: width / 2,
      baselineY: height * .6,
      maxWidth: kickerMaxWidth,
      lineHeight: kickerFontSize,
      maxLines: 1,
      letterSpacing: kickerFontSize * .19
    });
    const caption = layoutText(context, scene.caption || '', {
      font: `400 ${captionFontSize}px "DM Sans", sans-serif`,
      fontSize: captionFontSize,
      x: width / 2,
      baselineY: captionBaseline,
      maxWidth: width * .78,
      lineHeight: width * .045,
      maxLines: 2
    });
    return { kicker, title, caption };
  }

  function drawText(context, layout) {
    context.font = layout.font;
    const previousLetterSpacing = context.letterSpacing;
    if ('letterSpacing' in context) {
      context.letterSpacing = `${layout.letterSpacing}px`;
      layout.lines.forEach((line) => context.fillText(line.text, line.x, line.y));
      context.letterSpacing = typeof previousLetterSpacing === 'string' ? previousLetterSpacing : '0px';
      return;
    }

    const previousAlign = context.textAlign;
    context.textAlign = 'left';
    for (const line of layout.lines) {
      const characters = Array.from(line.text);
      const width = textWidth(context, line.text, layout.letterSpacing);
      let x = line.x - width / 2;
      characters.forEach((character, index) => {
        context.fillText(character, x, line.y);
        x += context.measureText(character).width;
        if (index < characters.length - 1) x += layout.letterSpacing;
      });
    }
    context.textAlign = previousAlign;
  }

  return Object.freeze({ layoutText, layoutSceneText, drawText });
}));
