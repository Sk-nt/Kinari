import { describe, expect, it } from 'vitest';
import { splitLinks } from './links';

describe('splitLinks', () => {
  it('文の中の URL を分け出す', () => {
    expect(splitLinks('資料は https://example.com/a?b=1 にあります')).toEqual([
      { text: '資料は ' },
      { text: 'https://example.com/a?b=1', href: 'https://example.com/a?b=1' },
      { text: ' にあります' },
    ]);
  });

  it('日本語の句読点・かっこ、文の終わりの点は URL に含めない', () => {
    expect(splitLinks('（http://a.jp）を見る。https://b.jp.')).toEqual([
      { text: '（' },
      { text: 'http://a.jp', href: 'http://a.jp' },
      { text: '）を見る。' },
      { text: 'https://b.jp', href: 'https://b.jp' },
      { text: '.' },
    ]);
  });

  it('URL がなければ、そのまま 1 つ', () => {
    expect(splitLinks('会議室 A')).toEqual([{ text: '会議室 A' }]);
    expect(splitLinks('')).toEqual([]);
  });
});
