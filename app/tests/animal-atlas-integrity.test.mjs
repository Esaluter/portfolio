import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { animalTypesConfig } from '../src/config/animals.config.ts';

const root = resolve(process.cwd(), 'public/assets/animals');
const frameSize = 192;
const atlases = {
  bear: ['sprint029/bear.png', 8, 9, [[0, 8], [1, 8], [2, 8], [3, 8], [7, 8]]],
  blackCat: ['sprint029/black_cat.png', 8, 11, [[0, 8], [1, 8], [2, 8], [4, 8], [7, 8]]],
  deer: ['sprint029/deer.png', 8, 8, [[0, 8], [1, 7], [2, 7], [4, 7], [5, 7]]],
  dog: ['sprint029/dog.png', 8, 10, [[0, 8], [1, 8], [2, 7], [3, 8], [6, 8]]],
  eagle: ['sprint029/eagle.png', 9, 11, [[0, 8], [1, 8], [3, 8], [5, 9], [7, 8]]],
  fox02: ['sprint029/fox_02.png', 7, 8, [[0, 7], [1, 7], [2, 7], [3, 7], [4, 7]]],
  gingerCat: ['sprint029/ginger_cat.png', 7, 11, [[0, 7], [1, 7], [2, 7], [3, 7], [6, 7]]],
  littleRaccoon: ['sprint029/little_raccoon.png', 7, 9, [[0, 7], [1, 7], [2, 7], [3, 7], [6, 7]]],
  owl: ['sprint029/owl.png', 8, 8, [[0, 8], [1, 8], [2, 8], [4, 8], [5, 8]]],
  raccoon: ['sprint029/raccoon.png', 7, 9, [[0, 7], [1, 7], [2, 7], [3, 7], [6, 7]]],
  scorpion: ['sprint029/scorpion.png', 8, 10, [[0, 8], [1, 8], [2, 8], [3, 8], [7, 8]]],
  whiteGrayCat: ['sprint029/white_gray_cat.png', 8, 11, [[0, 8], [1, 8], [2, 8], [4, 8], [7, 8]]],
  wolf: ['sprint029/wolf.png', 7, 9, [[0, 7], [1, 7], [2, 7], [3, 7], [5, 7]]],
};

const paeth = (a, b, c) => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

function readRgbaPng(path) {
  const file = readFileSync(path);
  expect(file.subarray(1, 4).toString()).toBe('PNG');
  const width = file.readUInt32BE(16);
  const height = file.readUInt32BE(20);
  expect(file[24]).toBe(8);
  expect(file[25]).toBe(6);
  const chunks = [];
  for (let offset = 8; offset < file.length;) {
    const length = file.readUInt32BE(offset);
    const type = file.subarray(offset + 4, offset + 8).toString();
    if (type === 'IDAT') chunks.push(file.subarray(offset + 8, offset + 8 + length));
    offset += length + 12;
  }
  const packed = inflateSync(Buffer.concat(chunks));
  const stride = width * 4;
  const pixels = Buffer.alloc(stride * height);
  let source = 0;
  for (let y = 0; y < height; y++) {
    const filter = packed[source++];
    for (let x = 0; x < stride; x++) {
      const raw = packed[source++];
      const left = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const up = y ? pixels[(y - 1) * stride + x] : 0;
      const upperLeft = y && x >= 4 ? pixels[(y - 1) * stride + x - 4] : 0;
      const value = filter === 0 ? raw
        : filter === 1 ? raw + left
          : filter === 2 ? raw + up
            : filter === 3 ? raw + Math.floor((left + up) / 2)
              : raw + paeth(left, up, upperLeft);
      pixels[y * stride + x] = value & 255;
    }
  }
  return { width, height, pixels };
}

function frameAlphaStats(image, column, row, width = frameSize, height = frameSize) {
  let opaque = 0;
  let edge = 0;
  const left = column * width;
  const top = row * height;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = image.pixels[((top + y) * image.width + left + x) * 4 + 3];
      if (alpha < 16) continue;
      opaque++;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) edge++;
    }
  }
  return { opaque, edge };
}

describe('Final Hotfix 030.1 animal atlas integrity', () => {
  it('keeps every configured Sprint 029 frame complete and inside its 192px cell', () => {
    for (const [type, [file, columns, rows, animationRows]] of Object.entries(atlases)) {
      const image = readRgbaPng(resolve(root, file));
      expect([image.width, image.height], type).toEqual([columns * frameSize, rows * frameSize]);
      for (const [row, frameCount] of animationRows) {
        for (let column = 0; column < frameCount; column++) {
          const stats = frameAlphaStats(image, column, row);
          expect(stats.opaque, `${type} row ${row} frame ${column}`).toBeGreaterThan(500);
          expect(stats.edge, `${type} row ${row} frame ${column}`).toBe(0);
        }
      }
    }
  });

  it('uses the source-derived animation lengths instead of reading neighboring cells', () => {
    const lengths = Object.fromEntries(Object.entries(animalTypesConfig).map(([type, config]) => [
      type,
      Object.fromEntries(Object.entries(config.animations).map(([state, animation]) => [state, animation.frameCount])),
    ]));
    expect(lengths.deer).toEqual({ idle: 8, walk: 7, run: 7, sit: 7, sleep: 7 });
    expect(lengths.dog.run).toBe(7);
    expect(lengths.gingerCat).toEqual({ idle: 7, walk: 7, run: 7, sit: 7, sleep: 7 });
    expect(lengths.wolf).toEqual({ idle: 7, walk: 7, run: 7, sit: 7, sleep: 7 });
  });

  it('contains all 48 complete Shiva frames and all eight original fox run frames', () => {
    const shiva = readRgbaPng(resolve(root, 'sprint029/shiva.png'));
    expect([shiva.width, shiva.height]).toEqual([6 * frameSize, 8 * frameSize]);
    for (let frame = 0; frame < 48; frame++) {
      const stats = frameAlphaStats(shiva, frame % 6, Math.floor(frame / 6));
      expect(stats.opaque, `Shiva frame ${frame}`).toBeGreaterThan(3000);
      expect(stats.edge, `Shiva frame ${frame}`).toBe(0);
    }

    const fox = readRgbaPng(resolve(root, 'fox/fox-run.png'));
    expect([fox.width, fox.height]).toEqual([1760, 150]);
    for (let frame = 0; frame < 8; frame++)
      expect(frameAlphaStats(fox, frame, 0, 220, 150).opaque, `original fox run frame ${frame}`).toBeGreaterThan(500);
  });
});
