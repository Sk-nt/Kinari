/**
 * 設定の「日付の式」に載せる、式で使える名前・記号の一覧（2026-12-17 の依頼）。
 * 例はすべて単体テストで、式として読めることを確かめる（説明と実際の動きがずれないように）
 */
export interface FormulaGuideItem {
  /** 日本語の名前（式に書くもの） */
  name: string;
  /** 英語の名前・別の書き方 */
  aliases: string;
  /** 何を表すか */
  description: string;
  /** 使用例の式 */
  example: string;
  /** 使用例が当てはまる日 */
  exampleNote: string;
}

export interface FormulaGuideGroup {
  id: string;
  title: string;
  summary: string;
  items: readonly FormulaGuideItem[];
}

export const FORMULA_GUIDE: readonly FormulaGuideGroup[] = [
  {
    id: 'values',
    title: '数を返すもの',
    summary: 'その日の日付や、月の中での位置を数で返します。== や < で数と比べて使います。',
    items: [
      {
        name: '日',
        aliases: 'day',
        description: '日にち（1〜31）',
        example: '日 == 10',
        exampleNote: '毎月 10 日',
      },
      {
        name: '月',
        aliases: 'month',
        description: '月（1〜12）',
        example: '月 == 4 かつ 日 == 1',
        exampleNote: '毎年 4 月 1 日',
      },
      {
        name: '年',
        aliases: 'year',
        description: '西暦の年',
        example: '年 % 2 == 0 かつ 月 == 1 かつ 日 == 10',
        exampleNote: '偶数の年の 1 月 10 日',
      },
      {
        name: '曜日',
        aliases: 'weekday',
        description: '曜日の番号（0＝日曜〜6＝土曜）。下の「日曜〜土曜」と比べると読みやすい',
        example: '曜日 == 月曜',
        exampleNote: '毎週月曜',
      },
      {
        name: '週',
        aliases: 'week',
        description: 'その月の何週目か（1〜5）。1〜7 日が 1、8〜14 日が 2…',
        example: '週 == 2 かつ 曜日 == 火曜',
        exampleNote: '毎月 第 2 火曜',
      },
      {
        name: '営業日目',
        aliases: 'workdayno',
        description: 'その月の何番目の営業日か（営業日でない日は 0）',
        example: '営業日目 == 3',
        exampleNote: '毎月 第 3 営業日',
      },
      {
        name: '末営業日目',
        aliases: 'workdayfromend',
        description: '月末から数えて何番目の営業日か（最終営業日が 1。営業日でない日は 0）',
        example: '末営業日目 == 1',
        exampleNote: '毎月 最終営業日',
      },
      {
        name: '日数',
        aliases: 'days',
        description: 'その月の日数（28〜31）',
        example: '日 == 日数 - 1',
        exampleNote: '毎月 月末の前の日',
      },
    ],
  },
  {
    id: 'conditions',
    title: '当てはまるかを返すもの',
    summary:
      'その日が当てはまれば真になります。そのまま書くか、「かつ」「または」でつなぎます。営業日・休みは設定の「営業日・休み」に従います。',
    items: [
      {
        name: '営業日',
        aliases: 'workday',
        description: '営業日（休みの曜日・祝日・会社の休みでない日。営業日にする日を含む）',
        example: '営業日 かつ 曜日 == 金曜',
        exampleNote: '営業日の金曜',
      },
      {
        name: '休日',
        aliases: 'offday',
        description: '営業日でない日',
        example: '休日 かつ 日 == 1',
        exampleNote: '1 日が休みに当たる月の 1 日',
      },
      {
        name: '祝日',
        aliases: 'holiday',
        description: '日本の祝日と、設定した会社などの休み',
        example: '祝日 かつ 曜日 == 月曜',
        exampleNote: '月曜の祝日',
      },
      {
        name: '月末',
        aliases: 'lastday',
        description: 'その月の最後の日',
        example: '月末',
        exampleNote: '毎月 月末',
      },
    ],
  },
  {
    id: 'weekdays',
    title: '曜日の名前',
    summary: '「曜日」と比べるための数です。',
    items: [
      {
        name: '日曜〜土曜',
        aliases: 'sun・mon・tue・wed・thu・fri・sat',
        description: '日曜＝0、月曜＝1 … 土曜＝6',
        example: '曜日 == 土曜 または 曜日 == 日曜',
        exampleNote: '毎週 土日',
      },
    ],
  },
  {
    id: 'operators',
    title: '記号とつなぐ言葉',
    summary: '比べる・計算する・組み合わせるときに使います。全角で書いてもかまいません。',
    items: [
      {
        name: '==',
        aliases: '=',
        description: '等しい',
        example: '日 == 5',
        exampleNote: '毎月 5 日',
      },
      {
        name: '!=',
        aliases: '',
        description: '等しくない',
        example: '営業日 かつ 曜日 != 水曜',
        exampleNote: '水曜をのぞく営業日',
      },
      {
        name: '<　<=　>　>=',
        aliases: '',
        description: 'より小さい・以下・より大きい・以上',
        example: '日 <= 7 かつ 曜日 == 月曜',
        exampleNote: '毎月 第 1 月曜',
      },
      {
        name: '+　-　*　/　%',
        aliases: '',
        description: '足す・引く・かける・割る・割ったあまり',
        example: '日 % 10 == 5',
        exampleNote: '5 のつく日（5・15・25 日）',
      },
      {
        name: 'in [ ]',
        aliases: '',
        description: '[ ] の中のどれかと等しい（, で区切る）',
        example: '日 in [5, 15, 25]',
        exampleNote: '5 のつく日',
      },
      {
        name: 'かつ',
        aliases: 'and・&&',
        description: '両方が当てはまる',
        example: '営業日 かつ 日 > 20',
        exampleNote: '21 日以降の営業日',
      },
      {
        name: 'または',
        aliases: 'or・||',
        description: 'どちらかが当てはまる',
        example: '日 == 15 または 月末',
        exampleNote: '15 日と月末',
      },
      {
        name: 'でない',
        aliases: 'not・!',
        description: '後ろに書いたものが当てはまらない（前に置く）',
        example: 'でない 祝日 かつ 曜日 == 月曜',
        exampleNote: '祝日でない月曜',
      },
      {
        name: '( )',
        aliases: '',
        description: '先にまとめて考える',
        example: '(日 == 1 または 日 == 15) かつ 営業日',
        exampleNote: '1 日と 15 日のうち、営業日の日',
      },
    ],
  },
];
