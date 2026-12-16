import type { NoteFileInput } from '../../data/repositories';
import { DomainError } from '../../domain/errors';

/**
 * 同期する写真・PDF の data URL の長さの上限（文字数）。
 * Firestore の 1 文書は 1 MiB（1,048,576 バイト）までで、名前などのほかの項目も入るので少し余らせる
 */
export const SYNC_LIMIT_CHARS = 900_000;
/** この端末だけに置く PDF の上限（バイト）。これより大きいものは入れない */
export const LOCAL_LIMIT_BYTES = 20 * 1024 * 1024;
/** 写真を縮めるときの、長い辺の大きさ（px） */
export const IMAGE_MAX_SIDE = 1600;

export type NoteFileKind = 'image' | 'pdf';

/** ノートに入れられる種類か（写真・PDF）。それ以外は null */
export function noteFileKind(mime: string): NoteFileKind | null {
  if (mime === 'application/pdf') return 'pdf';
  if (/^image\/(png|jpeg|webp|gif|avif|bmp)$/.test(mime)) return 'image';
  return null;
}

/** 保存先：同期する／この端末だけ／大きすぎて入れられない */
export function storageFor(
  dataUrlLength: number,
  byteSize: number,
): 'sync' | 'local' | 'too-large' {
  if (dataUrlLength <= SYNC_LIMIT_CHARS) return 'sync';
  if (byteSize <= LOCAL_LIMIT_BYTES) return 'local';
  return 'too-large';
}

/** 長い辺が max 以下になる大きさ（大きくはしない） */
export function fitWithin(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('read failed'));
    };
    reader.readAsDataURL(blob);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/webp', quality);
  });
}

/**
 * 写真を、同期できる大きさ（data URL が SYNC_LIMIT_CHARS 以下）になるまで縮める。
 * まず長い辺を IMAGE_MAX_SIDE にし、画質を下げ、それでも大きければさらに小さくする
 */
async function shrinkImage(file: File): Promise<NoteFileInput> {
  const bitmap = await createImageBitmap(file);
  try {
    const original = await readAsDataUrl(file);
    // 元から小さく、大きさも十分なら、そのまま使う（GIF の動きも残る）
    if (
      original.length <= SYNC_LIMIT_CHARS &&
      Math.max(bitmap.width, bitmap.height) <= IMAGE_MAX_SIDE
    ) {
      return {
        name: file.name,
        mime: file.type,
        size: file.size,
        width: bitmap.width,
        height: bitmap.height,
        dataUrl: original,
      };
    }
    let side = IMAGE_MAX_SIDE;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const size = fitWithin(bitmap.width, bitmap.height, side);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const context = canvas.getContext('2d');
      if (!context) break;
      context.drawImage(bitmap, 0, 0, size.width, size.height);
      for (const quality of [0.85, 0.72, 0.6]) {
        const blob = await canvasToBlob(canvas, quality);
        if (!blob) continue;
        const dataUrl = await readAsDataUrl(blob);
        if (dataUrl.length <= SYNC_LIMIT_CHARS) {
          return {
            name: file.name,
            mime: blob.type,
            size: blob.size,
            width: size.width,
            height: size.height,
            dataUrl,
          };
        }
      }
      side = Math.round(side * 0.75);
    }
  } finally {
    bitmap.close();
  }
  throw new DomainError('validation', `「${file.name}」を小さくできませんでした`);
}

/**
 * ノートに入れるファイルを、保存できる形にする。local が true なら、この端末だけに置く。
 * 入れられないとき（種類・大きさ）は DomainError（文はそのまま利用者に見せる）
 */
export async function prepareNoteFile(
  file: File,
): Promise<{ input: NoteFileInput; local: boolean }> {
  const kind = noteFileKind(file.type);
  if (kind === null) {
    throw new DomainError(
      'validation',
      `「${file.name}」は入れられません（写真か PDF を選んでください）`,
    );
  }
  if (kind === 'image') {
    try {
      return { input: await shrinkImage(file), local: false };
    } catch (error: unknown) {
      if (error instanceof DomainError) throw error;
      throw new DomainError('validation', `「${file.name}」を読み込めませんでした`);
    }
  }
  if (file.size > LOCAL_LIMIT_BYTES) {
    throw new DomainError('validation', `「${file.name}」は大きすぎます（20MB まで）`);
  }
  const dataUrl = await readAsDataUrl(file);
  const where = storageFor(dataUrl.length, file.size);
  if (where === 'too-large') {
    throw new DomainError('validation', `「${file.name}」は大きすぎます（20MB まで）`);
  }
  return {
    input: {
      name: file.name,
      mime: file.type,
      size: file.size,
      width: null,
      height: null,
      dataUrl,
    },
    local: where === 'local',
  };
}
