/**
 * Procedural natural-stone textures (SVG filters) used for the demo content,
 * so the CMS ships with good-looking images without any external assets.
 */
const rgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v) => v.toFixed(3));
};

// Moves the R channel of the noise into alpha (optionally inverted) and paints it with `color`.
const toAlpha = (color, invert) => {
  const [r, g, b] = rgb(color);
  return `0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  ${invert ? -1 : 1} 0 0 0 ${invert ? 1 : 0}`;
};

const layer = (id, l) => `
  <filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="${l.noise}" baseFrequency="${l.freq.join(' ')}" numOctaves="${l.oct ?? 5}" seed="${l.seed ?? 1}"/>
    <feColorMatrix type="matrix" values="${toAlpha(l.color, l.invert)}"/>
    <feComponentTransfer><feFuncA type="table" tableValues="${l.table}"/></feComponentTransfer>
    ${l.blur ? `<feGaussianBlur stdDeviation="${l.blur}"/>` : ''}
  </filter>`;

const cloud = (color, seed, opacity = 1, freq = [0.0028, 0.0028]) => ({ noise: 'fractalNoise', freq, oct: 5, seed, color, table: '0 0 0.05 0.25 0.55 0.8', opacity });
const vein = (color, seed, freq, angle, { opacity = 0.9, width = 'normal', blur = 0.6 } = {}) => ({
  noise: 'turbulence',
  freq,
  oct: 6,
  seed,
  color,
  invert: true,
  angle,
  blur,
  opacity,
  table: width === 'thin' ? '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.1 0.6 1' : width === 'bold' ? '0 0 0 0 0 0 0 0 0.05 0.3 0.7 1' : '0 0 0 0 0 0 0 0 0 0 0 0 0.1 0.5 1',
});
const speck = (color, seed, freq = 0.09, density = 'mid', opacity = 1) => ({
  noise: 'fractalNoise',
  freq: [freq, freq],
  oct: 2,
  seed,
  color,
  opacity,
  table: density === 'high' ? '0 0 0 0 0 1 1' : density === 'low' ? '0 0 0 0 0 0 0 0 1' : '0 0 0 0 0 0 1 1',
});

export const STONES = {
  carrara: { base: '#efedea', layers: [cloud('#c4c3c1', 3, 0.7), vein('#7c7f86', 11, [0.0012, 0.006], -32), vein('#9da0a6', 21, [0.003, 0.012], -40, { width: 'thin', opacity: 0.7 })] },
  calacatta: { base: '#f7f3ec', layers: [cloud('#e3d7c2', 5, 0.6), vein('#b08d57', 12, [0.0009, 0.004], -24, { width: 'bold', opacity: 0.85, blur: 1 }), vein('#8f8a83', 31, [0.002, 0.009], -30, { width: 'thin', opacity: 0.8 })] },
  nero: { base: '#151515', layers: [cloud('#2c2b2a', 4, 0.9), vein('#e9e5dc', 13, [0.0011, 0.005], -35, { opacity: 0.95 }), vein('#bdb7ac', 41, [0.0026, 0.011], -28, { width: 'thin', opacity: 0.6 })] },
  emperador: { base: '#4e3626', layers: [cloud('#7a573f', 6, 0.9, [0.004, 0.004]), cloud('#2f1f15', 9, 0.7, [0.006, 0.006]), vein('#d8c2a2', 14, [0.002, 0.01], -45, { opacity: 0.85 }), vein('#b8946f', 51, [0.004, 0.016], -50, { width: 'thin', opacity: 0.7 })] },
  verde: { base: '#173328', layers: [cloud('#2c5243', 7, 0.9, [0.004, 0.004]), vein('#d7eadf', 15, [0.0016, 0.007], -38, { opacity: 0.85 }), vein('#8fb9a3', 61, [0.004, 0.015], -30, { width: 'thin', opacity: 0.7 })] },
  crema: { base: '#e6d8bd', layers: [cloud('#d2bf9b', 8, 0.9, [0.004, 0.004]), vein('#c0a679', 16, [0.0018, 0.008], -20, { width: 'thin', opacity: 0.8 }), speck('#f4ead6', 71, 0.03, 'low', 0.5)] },
  galala: { base: '#ece1cb', layers: [cloud('#dccba8', 10, 0.8, [0.003, 0.006]), speck('#cdb48a', 81, 0.05, 'low', 0.6), vein('#d1bc95', 17, [0.002, 0.008], -15, { width: 'thin', opacity: 0.5 })] },
  sunny: { base: '#e2c99b', layers: [cloud('#caa86f', 19, 0.9, [0.0035, 0.007]), speck('#efdcb6', 91, 0.045, 'low', 0.6), vein('#b89058', 18, [0.002, 0.009], -10, { width: 'thin', opacity: 0.55 })] },
  onyx: { base: '#d58f31', layers: [cloud('#fbe3a8', 22, 0.9, [0.0012, 0.009]), cloud('#8b4511', 23, 0.6, [0.0016, 0.012]), vein('#fff4dc', 24, [0.0012, 0.004], -12, { width: 'bold', opacity: 0.6, blur: 2 })] },
  aswan: { base: '#8c4b3e', layers: [speck('#2a1d1a', 25, 0.07, 'mid'), speck('#d9a08b', 26, 0.09, 'low'), speck('#5a2c25', 27, 0.05, 'high', 0.6)] },
  halayeb: { base: '#8e8e8c', layers: [speck('#2b2b2b', 28, 0.08, 'mid'), speck('#e8e8e6', 29, 0.1, 'low'), speck('#5f5f5d', 30, 0.05, 'high', 0.6)] },
  travertine: { base: '#d9c7a7', layers: [cloud('#c8b28c', 32, 0.9, [0.0015, 0.02]), cloud('#efe3cb', 33, 0.7, [0.002, 0.03]), speck('#a68a5f', 34, 0.08, 'low', 0.5)] },
};

export function stoneSVG(name, { w = 1600, h = 1067 } = {}) {
  const s = STONES[name] || STONES.carrara;
  const big = Math.ceil(Math.hypot(w, h));
  const filters = s.layers.map((l, i) => layer(`l${i}`, l)).join('');
  const rects = s.layers
    .map((l, i) => {
      const rect = `<rect x="${(w - big) / 2}" y="${(h - big) / 2}" width="${big}" height="${big}" filter="url(#l${i})" opacity="${l.opacity ?? 1}"/>`;
      return l.angle ? `<g transform="rotate(${l.angle} ${w / 2} ${h / 2})">${rect}</g>` : rect;
    })
    .join('\n  ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">
  <defs>${filters}
  </defs>
  <rect width="${w}" height="${h}" fill="${s.base}"/>
  ${rects}
</svg>`;
}
