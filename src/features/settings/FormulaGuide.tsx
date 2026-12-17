import { FORMULA_GUIDE } from '../../domain/formulaGuide';

/**
 * 設定の「日付の式」：予定の日付のルールで使える式の名前・記号と、簡単な解説・使用例。
 * 一覧は domain/formulaGuide.ts（例は単体テストで、式として読めることを確かめている）
 */
export function FormulaGuide() {
  return (
    <div className="space-y-8">
      <div className="space-y-2 text-sm leading-relaxed text-ink-muted">
        <p>
          予定の小窓の「繰り返し」で「日付のルール」を選び、種類を「式」にすると、当てはまる日を短い式で決められます。
          式は日ごとに調べ、当てはまる日に予定を入れます。
        </p>
        <p>
          名前は日本語・英語のどちらでも書けます。日本語はつなげて書いても読めます（例：
          <code className="rounded bg-paper-sunken px-1 font-mono text-ink">
            営業日かつ日&gt;20
          </code>
          ）。全角の数字・記号もそのまま使えます。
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
                    名前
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
                  <tr key={item.name} className="border-t border-line align-top">
                    <th scope="row" className="px-3 py-2.5 font-normal whitespace-nowrap">
                      <code className="font-mono font-medium text-ink">{item.name}</code>
                      {item.aliases !== '' && (
                        <span className="block text-xs text-ink-muted">{item.aliases}</span>
                      )}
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
