import { describe, expect, it } from 'vitest';
import {
  childFolders,
  folderDescendantIds,
  folderPath,
  noteTitle,
  notesForTask,
} from './notes';
import type { Note, NoteFolder } from './types';

function folder(id: string, parentId: string | null, order = 1): NoteFolder {
  return {
    id,
    name: id,
    parentId,
    order,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

function note(id: string, overrides: Partial<Note> = {}): Note {
  return {
    id,
    title: id,
    body: '',
    folderId: null,
    taskIds: [],
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

// 仕事 ─ 会議 ─ 週次、仕事 ─ 資料、私用
const folders = [
  folder('仕事', null, 1),
  folder('私用', null, 2),
  folder('会議', '仕事', 1),
  folder('資料', '仕事', 2),
  folder('週次', '会議', 1),
];

describe('フォルダ', () => {
  it('中のフォルダを孫まで集める', () => {
    expect(folderDescendantIds('仕事', folders).sort()).toEqual(['会議', '資料', '週次'].sort());
    expect(folderDescendantIds('私用', folders)).toEqual([]);
  });

  it('最上位からのパスを返す', () => {
    expect(folderPath('週次', folders).map((f) => f.id)).toEqual(['仕事', '会議', '週次']);
  });

  it('すぐ下のフォルダを並び順で返す', () => {
    expect(childFolders(null, folders).map((f) => f.id)).toEqual(['仕事', '私用']);
    expect(childFolders('仕事', folders).map((f) => f.id)).toEqual(['会議', '資料']);
  });
});

describe('ノート', () => {
  it('タイトルが空なら「無題のノート」', () => {
    expect(noteTitle(note('a', { title: '  ' }))).toBe('無題のノート');
  });

  it('タスクを紐づけたノートを、更新が新しい順に返す', () => {
    const notes = [
      note('古い', { taskIds: ['t1'], updatedAt: '2026-12-01T00:00:00.000Z' }),
      note('関係なし', { taskIds: ['t2'] }),
      note('新しい', { taskIds: ['t1', 't2'], updatedAt: '2026-12-05T00:00:00.000Z' }),
    ];
    expect(notesForTask(notes, 't1').map((n) => n.id)).toEqual(['新しい', '古い']);
  });
});
