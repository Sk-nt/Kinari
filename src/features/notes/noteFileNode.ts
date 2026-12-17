import { Node, ReactNodeViewRenderer } from '@tiptap/react';
import { DEFAULT_NOTE_FILE_SIZE, noteFileSizeOf } from './noteFileSize';
import { NoteFileView } from './NoteFileView';

/**
 * ノートの本文の中の写真・PDF（1 つの塊として動かす・消す）。本文の HTML には
 * <figure data-note-file="ID" data-kind="image|pdf" data-name="名前" data-size="s|m|l|full"> だけを残し、
 * 中身は noteFiles 表から読む
 */
export const NoteFileNode = Node.create({
  name: 'noteFile',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      fileId: {
        default: '',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-note-file') ?? '',
        renderHTML: (attributes: Record<string, unknown>) => ({
          'data-note-file': attributes.fileId,
        }),
      },
      kind: {
        default: 'image',
        parseHTML: (element: HTMLElement) =>
          element.getAttribute('data-kind') === 'pdf' ? 'pdf' : 'image',
        renderHTML: (attributes: Record<string, unknown>) => ({ 'data-kind': attributes.kind }),
      },
      name: {
        default: '',
        parseHTML: (element: HTMLElement) => element.getAttribute('data-name') ?? '',
        renderHTML: (attributes: Record<string, unknown>) => ({ 'data-name': attributes.name }),
      },
      size: {
        default: DEFAULT_NOTE_FILE_SIZE,
        parseHTML: (element: HTMLElement) => noteFileSizeOf(element.getAttribute('data-size')),
        renderHTML: (attributes: Record<string, unknown>) => ({ 'data-size': attributes.size }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-note-file]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['figure', HTMLAttributes];
  },

  addNodeView() {
    return ReactNodeViewRenderer(NoteFileView);
  },
});
