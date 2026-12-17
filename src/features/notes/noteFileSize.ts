/** 本文の中の写真・PDF の大きさ（2026-12-17）。本文の HTML に data-size で残すので、ほかの端末にも同じ大きさで出る */
export type NoteFileSize = 's' | 'm' | 'l' | 'full';

export const NOTE_FILE_SIZES: readonly { value: NoteFileSize; label: string }[] = [
  { value: 's', label: '小' },
  { value: 'm', label: '中' },
  { value: 'l', label: '大' },
  { value: 'full', label: '全幅' },
];

/** 前に入れたもの（data-size がない）は全幅（それまでと同じ見た目） */
export const DEFAULT_NOTE_FILE_SIZE: NoteFileSize = 'full';

export function noteFileSizeOf(value: unknown): NoteFileSize {
  return value === 's' || value === 'm' || value === 'l' ? value : 'full';
}
