import { DomainError } from './errors';

/**
 * 2026-12-17 より前の、このアプリ専用の式（「営業日 かつ 日 == 5」の形）を読み、
 * スプレッドシートの関数の形（「AND(WORKDAY(D-1,1)=D, DAY(D)=5)」）に書き直す。
 * 前の形で保存された予定を、開いたとき・移行のときに新しい形にそろえるためだけに使う
 */

interface DayFacts {
  day: number;
  month: number;
  year: number;
  weekday: number;
  week: number;
  workday: boolean;
  offday: boolean;
  holiday: boolean;
  lastday: boolean;
  workdayno: number;
  workdayfromend: number;
  days: number;
}

const NAMES: Record<string, keyof DayFacts> = {
  day: 'day',
  日: 'day',
  month: 'month',
  月: 'month',
  year: 'year',
  年: 'year',
  weekday: 'weekday',
  曜日: 'weekday',
  week: 'week',
  週: 'week',
  workday: 'workday',
  営業日: 'workday',
  offday: 'offday',
  休日: 'offday',
  holiday: 'holiday',
  祝日: 'holiday',
  lastday: 'lastday',
  月末: 'lastday',
  workdayno: 'workdayno',
  営業日目: 'workdayno',
  workdayfromend: 'workdayfromend',
  末営業日目: 'workdayfromend',
  days: 'days',
  日数: 'days',
};

const CONSTANTS: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
  日曜: 0,
  月曜: 1,
  火曜: 2,
  水曜: 3,
  木曜: 4,
  金曜: 5,
  土曜: 6,
};

/* ---------- 式の読み取り ---------- */

type Token =
  | { type: 'number'; value: number; at: number }
  | { type: 'name'; value: string; at: number }
  | { type: 'op'; value: string; at: number };

/** 式に使える日本語の言葉（長いものから当てる） */
const JAPANESE_WORDS = [
  ...Object.keys(NAMES),
  ...Object.keys(CONSTANTS),
  'かつ',
  'または',
  'でない',
]
  .filter((word) => !/^[a-z]/u.test(word))
  .sort((a, b) => b.length - a.length);

const OPERATORS = [
  '==',
  '!=',
  '<=',
  '>=',
  '&&',
  '||',
  '<',
  '>',
  '=',
  '!',
  '+',
  '-',
  '*',
  '/',
  '%',
  '(',
  ')',
  '[',
  ']',
  ',',
];

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  // 全角の記号・数字も受け付ける
  const text = source.normalize('NFKC');
  while (i < text.length) {
    const rest = text.slice(i);
    const space = /^\s+/u.exec(rest);
    if (space) {
      i += space[0].length;
      continue;
    }
    const number = /^\d+/u.exec(rest);
    if (number) {
      tokens.push({ type: 'number', value: Number(number[0]), at: i });
      i += number[0].length;
      continue;
    }
    // 日本語の名前は、続けて書いても分かるよう、知っている言葉の長いものから当てる（「営業日かつ日==5」など）
    const word = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(rest)
      ? JAPANESE_WORDS.find((candidate) => rest.startsWith(candidate))
      : undefined;
    if (word !== undefined) {
      tokens.push({ type: 'name', value: word, at: i });
      i += word.length;
      continue;
    }
    const name = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(rest);
    if (name) {
      tokens.push({ type: 'name', value: name[0].toLowerCase(), at: i });
      i += name[0].length;
      continue;
    }
    const op = OPERATORS.find((candidate) => rest.startsWith(candidate));
    if (op === undefined) {
      throw new DomainError(
        'validation',
        `式の ${String(i + 1)} 文字目「${rest.charAt(0)}」が読めません`,
      );
    }
    tokens.push({ type: 'op', value: op, at: i });
    i += op.length;
  }
  return tokens;
}

type Node =
  | { kind: 'number'; value: number }
  | { kind: 'name'; key: keyof DayFacts }
  | { kind: 'list'; items: Node[] }
  | { kind: 'not'; operand: Node }
  | { kind: 'negate'; operand: Node }
  | { kind: 'binary'; op: string; left: Node; right: Node };

const AND_WORDS = new Set(['&&', 'and', 'かつ']);
const OR_WORDS = new Set(['||', 'or', 'または']);
const NOT_WORDS = new Set(['!', 'not', 'でない']);
const COMPARE = new Set(['==', '=', '!=', '<', '<=', '>', '>=']);

function parse(source: string): Node {
  const tokens = tokenize(source);
  let position = 0;
  const peek = () => tokens[position];
  const fail = (message: string): never => {
    throw new DomainError('validation', message);
  };
  const isWord = (words: Set<string>) => {
    const token = peek();
    return token !== undefined && token.type !== 'number' && words.has(token.value);
  };
  const expect = (value: string) => {
    const token = peek();
    if (token?.type !== 'op' || token.value !== value) fail(`「${value}」が足りません`);
    position += 1;
  };

  function or(): Node {
    let left = and();
    while (isWord(OR_WORDS)) {
      position += 1;
      left = { kind: 'binary', op: '||', left, right: and() };
    }
    return left;
  }
  function and(): Node {
    let left = not();
    while (isWord(AND_WORDS)) {
      position += 1;
      left = { kind: 'binary', op: '&&', left, right: not() };
    }
    return left;
  }
  function not(): Node {
    if (isWord(NOT_WORDS)) {
      position += 1;
      return { kind: 'not', operand: not() };
    }
    return compare();
  }
  function compare(): Node {
    const left = sum();
    const token = peek();
    if (token?.type === 'op' && COMPARE.has(token.value)) {
      position += 1;
      return { kind: 'binary', op: token.value === '=' ? '==' : token.value, left, right: sum() };
    }
    if (token?.type === 'name' && token.value === 'in') {
      position += 1;
      return { kind: 'binary', op: 'in', left, right: sum() };
    }
    return left;
  }
  function sum(): Node {
    let left = product();
    for (;;) {
      const token = peek();
      if (token?.type !== 'op' || (token.value !== '+' && token.value !== '-')) return left;
      position += 1;
      left = { kind: 'binary', op: token.value, left, right: product() };
    }
  }
  function product(): Node {
    let left = unary();
    for (;;) {
      const token = peek();
      if (token?.type !== 'op' || !['*', '/', '%'].includes(token.value)) return left;
      position += 1;
      left = { kind: 'binary', op: token.value, left, right: unary() };
    }
  }
  function unary(): Node {
    const token = peek();
    if (token?.type === 'op' && token.value === '-') {
      position += 1;
      return { kind: 'negate', operand: unary() };
    }
    return primary();
  }
  function primary(): Node {
    const token = peek();
    if (token === undefined) return fail('式が途中で終わっています');
    position += 1;
    if (token.type === 'number') return { kind: 'number', value: token.value };
    if (token.type === 'name') {
      const key = NAMES[token.value];
      if (key !== undefined) return { kind: 'name', key };
      const constant = CONSTANTS[token.value];
      if (constant !== undefined) return { kind: 'number', value: constant };
      return fail(`「${token.value}」という名前は使えません`);
    }
    if (token.value === '(') {
      const inner = or();
      expect(')');
      return inner;
    }
    if (token.value === '[') {
      const items: Node[] = [];
      if (!(peek()?.type === 'op' && peek()?.value === ']')) {
        items.push(or());
        while (peek()?.type === 'op' && peek()?.value === ',') {
          position += 1;
          items.push(or());
        }
      }
      expect(']');
      return { kind: 'list', items };
    }
    return fail(`式の ${String(token.at + 1)} 文字目「${token.value}」の位置がおかしいです`);
  }

  if (tokens.length === 0) fail('式を入力してください');
  const tree = or();
  const extra = peek();
  if (extra !== undefined) {
    fail(`式の ${String(extra.at + 1)} 文字目から後ろが読めません`);
  }
  return tree;
}


/** 前の形の名前を、スプレッドシートの関数の形にする（D は調べている日） */
const NAME_TO_FORMULA: Record<keyof DayFacts, string> = {
  day: 'DAY(D)',
  month: 'MONTH(D)',
  year: 'YEAR(D)',
  // 前の形は 0＝日曜〜6＝土曜。WEEKDAY は 1＝日曜〜7＝土曜
  weekday: '(WEEKDAY(D)-1)',
  week: 'ROUNDUP(DAY(D)/7,0)',
  workday: '(WORKDAY(D-1,1)=D)',
  offday: '(WORKDAY(D-1,1)<>D)',
  holiday: 'ISHOLIDAY(D)',
  lastday: '(D=EOMONTH(D,0))',
  workdayno: 'IF(WORKDAY(D-1,1)=D,NETWORKDAYS(EOMONTH(D,-1)+1,D),0)',
  workdayfromend: 'IF(WORKDAY(D-1,1)=D,NETWORKDAYS(D,EOMONTH(D,0)),0)',
  days: 'DAY(EOMONTH(D,0))',
};

const COMPARE_TO_FORMULA: Record<string, string> = {
  '==': '=',
  '!=': '<>',
  '<': '<',
  '<=': '<=',
  '>': '>',
  '>=': '>=',
};

function toFormula(node: Node): string {
  switch (node.kind) {
    case 'number':
      return String(node.value);
    case 'name':
      return NAME_TO_FORMULA[node.key];
    case 'list':
      return node.items.map(toFormula).join(',');
    case 'not':
      return `NOT(${toFormula(node.operand)})`;
    case 'negate':
      return `(-${toFormula(node.operand)})`;
    case 'binary': {
      const left = toFormula(node.left);
      if (node.op === '&&') return `AND(${left},${toFormula(node.right)})`;
      if (node.op === '||') return `OR(${left},${toFormula(node.right)})`;
      if (node.op === '%') return `MOD(${left},${toFormula(node.right)})`;
      if (node.op === 'in') {
        const items = node.right.kind === 'list' ? node.right.items : [node.right];
        if (items.length === 0) return 'FALSE';
        return `OR(${items.map((item) => `${left}=${toFormula(item)}`).join(',')})`;
      }
      const compare = COMPARE_TO_FORMULA[node.op];
      if (compare !== undefined) return `(${left}${compare}${toFormula(node.right)})`;
      return `(${left}${node.op}${toFormula(node.right)})`;
    }
  }
}

/** 外側のかっこを 1 組だけ外す（「(DAY(D)=5)」→「DAY(D)=5」。中のかっこと対応しているときだけ） */
function stripOuterParens(text: string): string {
  if (!text.startsWith('(') || !text.endsWith(')')) return text;
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')') depth -= 1;
    if (depth === 0 && i < text.length - 1) return text;
  }
  return text.slice(1, -1);
}

/** 前の形の式を、新しい形（先頭に = を付けたスプレッドシートの式）に書き直す。読めなければ DomainError */
export function convertLegacyFormula(expression: string): string {
  return `=${stripOuterParens(toFormula(parse(expression)))}`;
}
