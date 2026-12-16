import { createElement } from 'react';

/** 文字をそのまま HTML の本文として出せるようにする（変換できなかったときの控え） */
function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * 前に Markdown で書いた本文を、編集画面で開ける HTML にする。見出しはこの編集画面の段階（h3〜h5）に下げる。
 * Markdown の変換と HTML への書き出しは大きいので、古い本文を開いたときにだけ読み込む。
 * 読み込めなかったときは、行ごとの段落にして開く（書き直さない限り保存はしない）
 */
export async function markdownToEditorHtml(body: string): Promise<string> {
  try {
    const [{ renderToStaticMarkup }, { default: MarkdownPreview }] = await Promise.all([
      import('react-dom/server'),
      import('../tasks/detail/MarkdownPreview'),
    ]);
    const html = renderToStaticMarkup(createElement(MarkdownPreview, { source: body }));
    return html.replace(/<(\/?)h([1-6])\b/g, (_, slash: string, level: string) => {
      return `<${slash}h${String(Math.min(Number(level) + 2, 5))}`;
    });
  } catch {
    return body
      .split('\n')
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join('');
  }
}
