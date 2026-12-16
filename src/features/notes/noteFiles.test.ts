import { describe, expect, it } from 'vitest';
import {
  LOCAL_LIMIT_BYTES,
  SYNC_LIMIT_CHARS,
  fitWithin,
  noteFileKind,
  storageFor,
} from './noteFiles';

describe('ノートの写真・PDF', () => {
  it('写真と PDF だけを入れられる', () => {
    expect(noteFileKind('image/png')).toBe('image');
    expect(noteFileKind('image/jpeg')).toBe('image');
    expect(noteFileKind('application/pdf')).toBe('pdf');
    expect(noteFileKind('image/svg+xml')).toBeNull();
    expect(noteFileKind('text/plain')).toBeNull();
  });

  it('同期の上限までは同期し、それより大きければこの端末だけ、20MB を超えたら入れない', () => {
    expect(storageFor(SYNC_LIMIT_CHARS, 600_000)).toBe('sync');
    expect(storageFor(SYNC_LIMIT_CHARS + 1, 700_000)).toBe('local');
    expect(storageFor(SYNC_LIMIT_CHARS + 1, LOCAL_LIMIT_BYTES)).toBe('local');
    expect(storageFor(SYNC_LIMIT_CHARS + 1, LOCAL_LIMIT_BYTES + 1)).toBe('too-large');
  });

  it('長い辺を上限に合わせて縮め、小さいものは大きくしない', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(1000, 3000, 1600)).toEqual({ width: 533, height: 1600 });
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});
