export function previewLineIndex(lines: readonly { startTime: number; endTime: number }[], time: number, manual?: number) {
  if (manual !== undefined && lines[manual]) return manual;
  for (let index = lines.length - 1; index >= 0; index--) {
    if (time >= lines[index].startTime && time <= lines[index].endTime) return index;
  }
  return lines.findIndex((line) => line.startTime > time);
}
