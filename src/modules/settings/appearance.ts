import type { Appearance, AppearancePalette } from "../../shared/ipc/preferences";

export const palettes: { name: string; colors: AppearancePalette }[] = [
  { name: "Vida Nova", colors: ["#FEF1D7", "#DCB794", "#24809D", "#145C79"] },
  { name: "Oliveira", colors: ["#F3F0DC", "#BCC29C", "#547751", "#345648"] },
  { name: "Terra e mar", colors: ["#FAEBDD", "#D1AA91", "#3A8183", "#285A63"] },
  { name: "Azul do entardecer", colors: ["#EFF1F9", "#B9BBD4", "#596DA2", "#344675"] },
];
export const defaultAppearance: Appearance = { mode: "system", palette: palettes[0].colors };
export const validHex = (value: string) => /^#[\da-f]{6}$/i.test(value);

function rgb(color: string) {
  return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
}
function hex(channels: number[]) {
  return "#" + channels.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("");
}
export function mix(a: string, b: string, amount: number) {
  const other = rgb(b);
  return hex(rgb(a).map((value, index) => value + (other[index] - value) * amount));
}
export function contrast(a: string, b: string) {
  const luminance = (color: string) => rgb(color).reduce((sum, channel, index) => {
    const n = channel / 255;
    return sum + (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  const left = luminance(a), right = luminance(b);
  return (Math.max(left, right) + 0.05) / (Math.min(left, right) + 0.05);
}
function readable(color: string, background: string, target: number) {
  const end = contrast("#000000", background) > contrast("#ffffff", background) ? "#000000" : "#ffffff";
  for (let step = 0; step < 20; step++) {
    const variant = mix(color, end, step / 20);
    if (contrast(variant, background) >= target) return variant;
  }
  return end;
}
export function appearanceTokens([paper, sand, tide, deep]: AppearancePalette, dark: boolean) {
  const background = dark ? mix("#0d1519", deep, 0.09) : mix("#f7f5ef", paper, 0.29);
  const surface = dark ? mix("#17242a", tide, 0.09) : mix("#fffdfa", paper, 0.23);
  const hover = dark ? mix("#203138", tide, 0.12) : mix("#f1eee6", sand, 0.17);
  const sidebar = dark ? mix("#15232b", deep, 0.23) : mix("#efebe1", sand, 0.25);
  const action = dark ? mix(tide, "#ffffff", 0.16) : deep;
  const ink = dark ? "#f8f3e8" : "#162b33";
  return {
    "--background": background, "--surface": surface, "--surface-hover": hover, "--sidebar": sidebar,
    "--text": readable(ink, surface, 7), "--muted": readable(mix(ink, surface, 0.45), surface, 4.5),
    "--accent": readable(tide, surface, 4.5), "--action": action, "--on-action": readable(ink, action, 4.5),
    "--border": mix(surface, dark ? "#ffffff" : "#000000", 0.18),
    "--field-border": readable(mix(surface, tide, 0.28), surface, 3),
    "--sand": sand, "--paper": paper,
  };
}

export function toHsl(color: string) {
  const [r, g, b] = rgb(color).map((value) => value / 255);
  const high = Math.max(r, g, b), low = Math.min(r, g, b), delta = high - low;
  const light = (high + low) / 2;
  const hue = delta === 0 ? 0 : high === r ? ((g - b) / delta + 6) % 6 : high === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [Math.round(hue * 60) % 360, Math.round(delta ? 100 * delta / (1 - Math.abs(2 * light - 1)) : 0), Math.round(light * 100)];
}
export function fromHsl(hue: number, saturation: number, lightness: number) {
  const l = lightness / 100;
  const a = saturation / 100 * Math.min(l, 1 - l);
  return hex([0, 8, 4].map((offset) => {
    const k = (offset + hue / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  })).toUpperCase();
}
