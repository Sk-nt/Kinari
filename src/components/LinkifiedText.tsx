import { splitLinks } from '../lib/links';

/**
 * 文をそのまま（改行も）出し、中の URL は押すと別のタブで開くリンクにする（2026-12-18 の依頼）
 */
export function LinkifiedText({ text }: { text: string }) {
  return (
    <span className="whitespace-pre-wrap break-words">
      {splitLinks(text).map((part, index) =>
        part.href === undefined ? (
          part.text
        ) : (
          <a
            key={`${String(index)}:${part.href}`}
            href={part.href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-ai underline underline-offset-2 hover:decoration-2"
          >
            {part.text}
          </a>
        ),
      )}
    </span>
  );
}
