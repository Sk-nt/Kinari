import { format } from 'date-fns';
import { ja } from 'date-fns/locale/ja';
import { noteBodyText } from '../../domain/notes';
import type { Timestamp } from '../../domain/types';

/** 更新日時の表示（例：12月15日 9:30） */
export function formatUpdatedAt(value: Timestamp): string {
  return format(new Date(value), 'M月d日 H:mm', { locale: ja });
}

/** 本文の書き出し（書式や記号を落として 1 行に） */
export function excerpt(body: string, length = 80): string {
  const text = noteBodyText(body);
  return text.length > length ? `${text.slice(0, length)}…` : text;
}
