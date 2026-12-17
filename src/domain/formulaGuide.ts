/**
 * 設定の「日付の式」に載せる、式で使える関数・演算子の一覧（2026-12-17 にスプレッドシートの関数の形に作り直した）。
 * 例はすべて単体テストで、式として読めることを確かめる（説明と実際の動きがずれないように）
 */
export interface FormulaGuideItem {
  /** 関数の名前・演算子 */
  name: string;
  /** 書き方（引数） */
  syntax: string;
  /** 何をするか */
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
    id: 'dates',
    title: '日付の関数',
    summary:
      'D は調べている日です。日付はスプレッドシートと同じく数（シリアル値）なので、D-1 は前の日、D+7 は 1 週間後です。',
    items: [
      {
        name: 'D',
        syntax: 'D',
        description: '調べている日。式はカレンダーの日ごとに計算し、TRUE になった日に予定を入れる',
        example: '=D=DATE(2027,1,10)',
        exampleNote: '2027 年 1 月 10 日だけ',
      },
      {
        name: 'DAY',
        syntax: 'DAY(日付)',
        description: '日にち（1〜31）',
        example: '=DAY(D)=10',
        exampleNote: '毎月 10 日',
      },
      {
        name: 'MONTH',
        syntax: 'MONTH(日付)',
        description: '月（1〜12）',
        example: '=AND(MONTH(D)=4,DAY(D)=1)',
        exampleNote: '毎年 4 月 1 日',
      },
      {
        name: 'YEAR',
        syntax: 'YEAR(日付)',
        description: '西暦の年',
        example: '=AND(MOD(YEAR(D),2)=0,MONTH(D)=1,DAY(D)=10)',
        exampleNote: '偶数の年の 1 月 10 日',
      },
      {
        name: 'WEEKDAY',
        syntax: 'WEEKDAY(日付, [種類])',
        description:
          '曜日の番号。種類を省くか 1 なら 1＝日曜〜7＝土曜、2 なら 1＝月曜〜7＝日曜、3 なら 0＝月曜〜6＝日曜',
        example: '=WEEKDAY(D)=2',
        exampleNote: '毎週 月曜',
      },
      {
        name: 'DATE',
        syntax: 'DATE(年, 月, 日)',
        description: '年・月・日から日付を作る（32 日のように月をこえると、次の月へ進む）',
        example: '=D=DATE(YEAR(D),MONTH(D),15)',
        exampleNote: '毎月 15 日',
      },
      {
        name: 'EOMONTH',
        syntax: 'EOMONTH(日付, 月数)',
        description: '月数だけ先（マイナスなら前）の月の末日',
        example: '=D=EOMONTH(D,0)',
        exampleNote: '毎月 月末',
      },
      {
        name: 'EDATE',
        syntax: 'EDATE(日付, 月数)',
        description: '月数だけ先（マイナスなら前）の同じ日（ない日は、その月の末日）',
        example: '=D=EDATE(DATE(2027,1,31),1)',
        exampleNote: '2027 年 2 月 28 日',
      },
      {
        name: 'DAYS',
        syntax: 'DAYS(終わりの日付, 始めの日付)',
        description: '2 つの日付の間の日数',
        example: '=MOD(DAYS(D,DATE(2027,1,4)),14)=0',
        exampleNote: '2027 年 1 月 4 日から 2 週間ごと',
      },
    ],
  },
  {
    id: 'workdays',
    title: '営業日の関数',
    summary:
      '休みは設定の「営業日・休み」（休みの曜日・祝日・会社の休み・営業日にする日）に従います。スプレッドシートのように休みの一覧を引数で渡す必要はありません。',
    items: [
      {
        name: 'WORKDAY',
        syntax: 'WORKDAY(日付, 日数)',
        description:
          '日付から、営業日を日数だけ進めた日（マイナスなら戻る）。WORKDAY(D-1,1)=D で「D が営業日」になる',
        example: '=D=WORKDAY(EOMONTH(D,-1),3)',
        exampleNote: '毎月 第 3 営業日',
      },
      {
        name: 'WORKDAY',
        syntax: 'WORKDAY(日付, -1)',
        description: '前の営業日。月末の次の日から 1 つ戻すと、最終営業日になる',
        example: '=D=WORKDAY(EOMONTH(D,0)+1,-1)',
        exampleNote: '毎月 最終営業日',
      },
      {
        name: 'NETWORKDAYS',
        syntax: 'NETWORKDAYS(始めの日付, 終わりの日付)',
        description: '2 つの日付の間（両端を含む）の営業日の数',
        example: '=AND(WORKDAY(D-1,1)=D,NETWORKDAYS(D,EOMONTH(D,0))=2)',
        exampleNote: '毎月 月末から 2 番目の営業日',
      },
      {
        name: 'ISHOLIDAY',
        syntax: 'ISHOLIDAY(日付)',
        description: '日本の祝日か、設定した会社などの休みなら TRUE（このアプリだけの関数）',
        example: '=AND(ISHOLIDAY(D),WEEKDAY(D)=2)',
        exampleNote: '月曜の祝日',
      },
    ],
  },
  {
    id: 'logic',
    title: '条件の関数',
    summary: '条件を組み合わせます。比べた結果（TRUE・FALSE）をそのまま渡せます。',
    items: [
      {
        name: 'AND',
        syntax: 'AND(条件1, 条件2, …)',
        description: 'すべてが TRUE なら TRUE',
        example: '=AND(WORKDAY(D-1,1)=D,WEEKDAY(D)=6)',
        exampleNote: '営業日の金曜',
      },
      {
        name: 'OR',
        syntax: 'OR(条件1, 条件2, …)',
        description: 'どれかが TRUE なら TRUE',
        example: '=OR(DAY(D)=15,D=EOMONTH(D,0))',
        exampleNote: '毎月 15 日と月末',
      },
      {
        name: 'NOT',
        syntax: 'NOT(条件)',
        description: 'TRUE と FALSE を入れ替える',
        example: '=AND(NOT(ISHOLIDAY(D)),WEEKDAY(D)=2)',
        exampleNote: '祝日でない月曜',
      },
      {
        name: 'IF',
        syntax: 'IF(条件, TRUE のとき, [FALSE のとき])',
        description: '条件によって、使う式を変える',
        example: '=IF(MONTH(D)=12,DAY(D)=20,DAY(D)=25)',
        exampleNote: '12 月は 20 日、ほかの月は 25 日',
      },
    ],
  },
  {
    id: 'numbers',
    title: '数の関数',
    summary: '日にちを割ったり、まるめたりするときに使います。',
    items: [
      {
        name: 'MOD',
        syntax: 'MOD(数, 割る数)',
        description: '割ったあまり',
        example: '=MOD(DAY(D),10)=5',
        exampleNote: '5 のつく日（5・15・25 日）',
      },
      {
        name: 'ROUNDUP',
        syntax: 'ROUNDUP(数, 桁数)',
        description: '切り上げる（ROUNDDOWN は切り捨て、ROUND は四捨五入）',
        example: '=AND(ROUNDUP(DAY(D)/7,0)=2,WEEKDAY(D)=3)',
        exampleNote: '毎月 第 2 火曜',
      },
      {
        name: 'INT',
        syntax: 'INT(数)',
        description: '小数を切り捨てた整数',
        example: '=INT((DAY(D)-1)/7)=0',
        exampleNote: '毎月 1〜7 日',
      },
      {
        name: 'MIN',
        syntax: 'MIN(数1, 数2, …)',
        description: 'いちばん小さい数（MAX はいちばん大きい数。ABS は絶対値）',
        example: '=D=MIN(DATE(YEAR(D),MONTH(D),31),EOMONTH(D,0))',
        exampleNote: '毎月 31 日（ない月は月末）',
      },
    ],
  },
  {
    id: 'operators',
    title: '演算子',
    summary: '比べる・計算するときに使います。全角で書いてもかまいません。',
    items: [
      {
        name: '=',
        syntax: 'A=B',
        description: '等しい（式の先頭の = は、書いても書かなくてもよい）',
        example: '=DAY(D)=5',
        exampleNote: '毎月 5 日',
      },
      {
        name: '<>',
        syntax: 'A<>B',
        description: '等しくない',
        example: '=AND(WORKDAY(D-1,1)=D,WEEKDAY(D)<>4)',
        exampleNote: '水曜をのぞく営業日',
      },
      {
        name: '<　<=　>　>=',
        syntax: 'A<B など',
        description: 'より小さい・以下・より大きい・以上',
        example: '=AND(DAY(D)<=7,WEEKDAY(D)=2)',
        exampleNote: '毎月 第 1 月曜',
      },
      {
        name: '+　-　*　/',
        syntax: 'A+B など',
        description: '足す・引く・かける・割る。日付に足すと、その日数だけ先の日',
        example: '=D=EOMONTH(D,0)-1',
        exampleNote: '毎月 月末の前の日',
      },
      {
        name: '( )',
        syntax: '(A+B)*C',
        description: '先にまとめて計算する',
        example: '=INT((DAY(D)+6)/7)=4',
        exampleNote: '毎月 22〜28 日',
      },
    ],
  },
];
