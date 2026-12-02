// Contrast check for the Leo palette tokens in globals.css.
// Usage: node docs/redesign/wave7/contrast.mjs
// Prints each text pair's ratio; all text pairs must be 4.5 or better.
function luminance(hex) {
  const rgb = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const pairs = [
  ["ink on paper, light", "#23211D", "#FDFCF8"],
  ["ink on paper, dark", "#F2EBDF", "#211C16"],
  ["muted on paper, light", "#6F6A5E", "#FDFCF8"],
  ["muted on surface, dark", "#B3A58F", "#2A231B"],
  ["faint on paper, light", "#756F61", "#FDFCF8"],
  ["faint on surface, dark", "#9C8E74", "#2A231B"],
  ["accent on paper, light", "#A85B12", "#FDFCF8"],
  ["accent on surface, dark", "#E0A458", "#2A231B"],
  ["on-accent on accent, light", "#FDFCF8", "#A85B12"],
  ["on-accent on accent, dark", "#211C16", "#E0A458"],
  ["ink on raised, light", "#23211D", "#F3EDE0"],
  ["ink on raised, dark", "#F2EBDF", "#372E22"],
  ["accent-strong on raised, light", "#8A4A0E", "#F3EDE0"],
  ["accent-strong on raised, dark", "#E5B160", "#372E22"],
  ["muted on raised, light", "#6F6A5E", "#F3EDE0"],
  ["muted on raised, dark", "#B3A58F", "#372E22"],
];
for (const [name, fg, bg] of pairs) {
  const r = ratio(fg, bg);
  console.log(`${r.toFixed(2)}  ${r >= 4.5 ? "pass" : "FAIL"}  ${name}`);
}
