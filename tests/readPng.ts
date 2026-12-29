import { inflateSync } from 'node:zlib';

const RGB_COLOR_TYPE = 2;
const BYTES_PER_PIXEL = 3;

export interface Png {
  width: number;
  height: number;
  /** Rood, groen en blauw per pixel, van linksboven naar rechtsonder. */
  pixels: Uint8Array;
}

/** De voorspelling die bij een PNG-filter hoort, uit de pixels links, boven en linksboven. */
function predict(filter: number, left: number, up: number, upLeft: number): number {
  switch (filter) {
    case 0:
      return 0;
    case 1:
      return left;
    case 2:
      return up;
    case 3:
      return Math.floor((left + up) / 2);
    case 4: {
      const estimate = left + up - upLeft;
      const candidates = [left, up, upLeft];
      const distances = candidates.map((value) => Math.abs(estimate - value));
      return candidates[distances.indexOf(Math.min(...distances))];
    }
    default:
      throw new Error(`Onbekend PNG-filter ${filter}`);
  }
}

/** Voegt de beeldgegevens uit de losse blokken samen en pakt ze uit. */
function readImageData(file: Buffer): Buffer {
  const data: Buffer[] = [];
  for (let offset = 8; offset < file.length; ) {
    const length = file.readUInt32BE(offset);
    const type = file.toString('latin1', offset + 4, offset + 8);
    if (type === 'tRNS') throw new Error('De afbeelding heeft een doorzichtige kleur');
    if (type === 'IDAT') data.push(file.subarray(offset + 8, offset + 8 + length));
    offset += length + 12;
  }
  return inflateSync(Buffer.concat(data));
}

/** Rekent de filters terug; elke rij begint met een byte die het filter aangeeft. */
function unfilter(raw: Buffer, width: number, height: number): Uint8Array {
  const stride = width * BYTES_PER_PIXEL;
  const pixels = new Uint8Array(stride * height);
  // Buiten de afbeelding telt elke waarde als 0.
  const valueAt = (x: number, y: number) => (x < 0 || y < 0 ? 0 : pixels[y * stride + x]);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    const filter = raw[rowStart];
    for (let x = 0; x < stride; x++) {
      const previous = x - BYTES_PER_PIXEL;
      const prediction = predict(filter, valueAt(previous, y), valueAt(x, y - 1), valueAt(previous, y - 1));
      pixels[y * stride + x] = raw[rowStart + 1 + x] + prediction;
    }
  }
  return pixels;
}

/** Leest een PNG van 8 bits RGB zonder doorzichtigheid; elke andere soort geeft een fout. */
export function readPng(file: Buffer): Png {
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  const [bitDepth, colorType, , , interlace] = file.subarray(24, 29);
  if (bitDepth !== 8 || colorType !== RGB_COLOR_TYPE || interlace !== 0) {
    throw new Error(`Geen gewone RGB-afbeelding: ${bitDepth} bits, kleurtype ${colorType}`);
  }
  return { width, height, pixels: unfilter(readImageData(file), width, height) };
}
