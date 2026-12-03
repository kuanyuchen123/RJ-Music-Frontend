const KBPS = {
  mpeg1: [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  mpeg2: [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const SAMPLE_RATES = [44100, 48000, 32000];
// About a quarter of a second.
const MIN_FRAMES = 10;

/** The length of the MP3 frame that starts here, or 0 if one doesn't. */
function frameLength(data: Uint8Array, at: number) {
  if (at + 4 > data.length || data[at] !== 0xff) return 0;
  const second = data[at + 1] ?? 0;
  const third = data[at + 2] ?? 0;
  // The first 11 bits are always on. Then comes the version, where 1 isn't
  // used, and the layer, where 1 means Layer 3, the "3" in MP3.
  const version = (second >> 3) & 3;
  if (second >> 5 !== 7 || version === 1 || ((second >> 1) & 3) !== 1) return 0;

  const isMpeg1 = version === 3;
  const kbps = KBPS[isMpeg1 ? "mpeg1" : "mpeg2"][(third >> 4) - 1];
  const baseRate = SAMPLE_RATES[(third >> 2) & 3];
  if (!kbps || !baseRate) return 0;
  // MPEG-2 halves the sample rate, and MPEG-2.5 halves it again.
  const sampleRate = baseRate / (isMpeg1 ? 1 : version === 2 ? 2 : 4);
  const padding = (third >> 1) & 1;
  return Math.floor(((isMpeg1 ? 144 : 72) * kbps * 1000) / sampleRate) + padding;
}

/** Skips the ID3 tags at the start, which hold details such as cover art. */
function skipTags(data: Uint8Array) {
  let at = 0;
  // "ID3"
  while (data[at] === 0x49 && data[at + 1] === 0x44 && data[at + 2] === 0x33) {
    if (at + 10 > data.length) return data.length;
    // Only 7 bits of each byte are used for the size.
    const size = data
      .subarray(at + 6, at + 10)
      .reduce((total, byte) => total * 128 + (byte & 0x7f), 0);
    const footer = (data[at + 5] ?? 0) & 0x10 ? 10 : 0;
    at += 10 + size + footer;
  }
  return at;
}

/**
 * Returns the audio without the tags before and after it, or null if this isn't
 * an MP3. At least half of what's left after the starting tags must be MP3
 * frames, so a few real frames can't hide another kind of file.
 *
 * Only reads through the file once. A general audio parser took 5 seconds for
 * each MB of a file made to slow it down.
 */
export function findMp3Audio(data: Uint8Array) {
  const start = skipTags(data);
  let first = -1;
  let end = start;
  let frames = 0;
  let frameBytes = 0;

  for (let at = start; at < data.length; ) {
    const length = frameLength(data, at);
    if (length === 0 || at + length > data.length) {
      at++;
      continue;
    }
    if (first < 0) first = at;
    frames++;
    frameBytes += length;
    at += length;
    end = at;
  }

  if (frames < MIN_FRAMES || frameBytes < (data.length - start) / 2) return null;
  return data.subarray(first, end);
}
