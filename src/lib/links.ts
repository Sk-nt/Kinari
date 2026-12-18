/** 文の中の URL（http・https）。日本語の閉じかっこ・句読点で URL を終える */
const URL_PATTERN = /https?:\/\/[^\s<>"'）」』】、。，]+/g;

export interface TextPart {
  text: string;
  /** URL のときだけ入る */
  href?: string;
}

/** 文を、ふつうの文字と URL に分ける（2026-12-18。予定・タスクの詳細で URL を押せるようにする） */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  const pattern = new RegExp(URL_PATTERN.source, 'g');
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const start = match.index;
    // 文の終わりの「.」「,」「)」は URL に含めない
    const url = match[0].replace(/[.,;:!?)]+$/, '');
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: url, href: url });
    last = start + url.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
