// The rack and the search Worker must interpret formats the same way.
const formats = [
  [3000, 'Double magnum', /\bdouble[ -]+magnums?\b/i],
  [1500, 'Magnum', /\bmag(?:num)?s?\b/i],
  [750, 'Standard', /\b(?:standard(?:[ -]+bottles?)?|regular[ -]+bottles?)\b/i],
  [375, 'Half bottle', /\b(?:half[ -]+bottles?|demis?)\b/i],
  [187, 'Split', /\b(?:splits?|piccolos?)\b/i],
];
const volume = /(?<!\w)(\d+(?:[.,]\d+)?|\.\d+)[\s-]*(ml|cl|l|(?:milli|centi)?lit(?:er|re)s?)\b/i;

function milliliters([, amount, unit]) {
  const factor = {m:1, c:10, l:1000}[unit[0].toLowerCase()];
  const number = factor === 1 ? amount.replace(/,(?=\d{3}$)/, '') : amount;
  return Number(number.replace(',', '.')) * factor;
}

function recordedVolume(value) {
  const text = String(value ?? '').trim();
  const match = text.match(volume);
  if (match) return milliliters(match);
  if (/^\d+$/.test(text)) return Number(text);
  return formats.find(([, , pattern]) => pattern.test(text))?.[0];
}

export function bottleSize(value) {
  const ml = recordedVolume(value);
  if (!ml) return String(value ?? '').trim();
  return ml >= 1000 ? ml / 1000 + ' L' : ml + ' mL';
}

export function sizeLabel(value) {
  const ml = recordedVolume(value);
  const name = formats.find(([size]) => size === ml)?.[1];
  return name ? name + ' (' + bottleSize(value) + ')' : bottleSize(value);
}

export function compareSizes(a, b) {
  return (recordedVolume(a) ?? Infinity) - (recordedVolume(b) ?? Infinity) || a.localeCompare(b);
}

// Pull volume out before text tokenization splits decimals. A note or
// producer mentioning a magnum must never override the recorded size.
export function parseSizeQuery(query) {
  const checks = [];
  let text = String(query ?? '');
  const numeric = text.match(volume);
  if (numeric) {
    const ml = milliliters(numeric);
    checks.push(size => size === ml);
    text = text.replace(volume, ' ');
  }
  for (const [ml, , pattern] of formats) {
    if (!pattern.test(text)) continue;
    checks.push(size => size === ml);
    text = text.replace(pattern, ' ');
  }
  const range = /\b(large|small)[ -]+formats?\b/i;
  const kind = text.match(range)?.[1].toLowerCase();
  if (kind) {
    checks.push(size => kind === 'large' ? size > 750 : size > 0 && size < 750);
    text = text.replace(range, ' ');
  }
  return {
    text: checks.length ? text.replace(/\(\s*\)|\bbottles?\b/gi, ' ').trim() : text,
    matches(value) {
      if (!checks.length) return true;
      const size = recordedVolume(value);
      return checks.every(check => check(size));
    },
  };
}
