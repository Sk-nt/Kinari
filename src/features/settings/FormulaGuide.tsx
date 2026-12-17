import { FORMULA_GUIDE } from '../../domain/formulaGuide';

/**
 * 設定の「日付の式」：予定の日付のルールで使える関数・演算子（スプレッドシートの形）と、簡単な解説・使用例。
 * 一覧は domain/formulaGuide.ts（例は単体テストで、式として読めることを確かめている）
 */
export function FormulaGuide() {
  return (
    <div className="space-y-8">
      <div className="space-y-2 text-sm leading-relaxed text-ink-muted">
        <p>
          予定の小窓の「繰り返し」で「日付のルール」を選び、種類を「式」にすると、当てはまる日をスプレッドシートと同じ形の式で決められます。
          式はカレンダーの日ごとに計算し、TRUE（または 0 でない数）になった日に予定を入れます。
        </p>
        <p>
          調べている日は <code className="rounded bg-paper-sunken px-1 font-mono text-ink">D</code>{' '}
          と書きます（例：
          <code className="rounded bg-paper-sunken px-1 font-mono text-ink">=WEEKDAY(D)=2</code>
          で毎週月曜）。関数の名前は大文字・小文字のどちらでもよく、全角で書いてもかまいません。
        </p>
        <p>
          前の書き方（「営業日 かつ 日 == 5」など）で作った式は、この形に自動で書き直しています。
        </p>
      </div>

      {FORMULA_GUIDE.map((group) => (
        <section key={group.id} aria-labelledby={`formula-${group.id}`} className="space-y-3">
          <div className="space-y-1">
            <h3 id={`formula-${group.id}`} className="text-sm font-semibold text-ink">
              {group.title}
            </h3>
            <p className="text-sm text-ink-muted">{group.summary}</p>
          </div>
          {/* 狭い画面では表を横にスクロールする。キーボードでもスクロールできるよう、表の枠に移れるようにする */}
          <div
            role="region"
            aria-labelledby={`formula-${group.id}`}
            tabIndex={0}
            className="overflow-x-auto rounded-lg border border-line"
          >
            <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
              <thead className="bg-paper-sunken text-xs text-ink-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    書き方
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    意味
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    使用例
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => (
                  <tr key={item.syntax} className="border-t border-line align-top">
                    <th scope="row" className="px-3 py-2.5 font-normal whitespace-nowrap">
                      <code className="font-mono font-medium text-ink">{item.syntax}</code>
                    </th>
                    <td className="px-3 py-2.5 text-ink">{item.description}</td>
                    <td className="px-3 py-2.5">
                      <code className="font-mono text-ink">{item.example}</code>
                      <span className="block text-xs text-ink-muted">{`→ ${item.exampleNote}`}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
