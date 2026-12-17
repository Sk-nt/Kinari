import { addDays } from 'date-fns';
import { parseDateOnly, toDateOnly } from '../lib/date';
import { DomainError } from './errors';
import { holidayName, isWorkday, nearestWorkday, workdaysOfMonth } from './workdays';
import type { CalendarSettings, DateOnly, DateRule, HolidayShift } from './types';

/**
 * 予定の日付のルール（2026-12-16）。毎月の決まった日・営業日・第 n 営業日と、
 * それで表せないときのための、このアプリ専用の短い式。
 *
 * 式で使えるもの（日本語・英語どちらの名前でもよい）：
 * - 日（day）・月（month）・年（year）・曜日（weekday、0＝日〜6＝土）・週（week、その月の何週目か 1〜5）
 * - 営業日（workday）・休日（offday）・祝日（holiday）・月末（lastday）：当てはまれば真
 * - 営業日目（workdayno）：その月の何番目の営業日か（営業日でなければ 0）
 * - 末営業日目（workdayfromend）：月末から数えて何番目の営業日か（最終営業日は 1）
 * - 日数（days）：その月の日数
 * - 日曜〜土曜（sun〜sat）：曜日の番号
 * - 演算：== != < <= > >= + - * / %、かつ（&& and）、または（|| or）、でない（! not）、in [1, 2]、( )
 */

const MONTH_END = 32;

type Value = number | boolean | number[];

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

function toNumber(value: Value): number {
  if (Array.isArray(value)) return Number.NaN;
  return typeof value === 'boolean' ? Number(value) : value;
}

function toBoolean(value: Value): boolean {
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === 'boolean' ? value : value !== 0;
}

function evaluate(node: Node, facts: DayFacts): Value {
  switch (node.kind) {
    case 'number':
      return node.value;
    case 'name':
      return facts[node.key];
    case 'list':
      return node.items.map((item) => toNumber(evaluate(item, facts)));
    case 'not':
      return !toBoolean(evaluate(node.operand, facts));
    case 'negate':
      return -toNumber(evaluate(node.operand, facts));
    case 'binary': {
      if (node.op === '&&')
        return toBoolean(evaluate(node.left, facts)) && toBoolean(evaluate(node.right, facts));
      if (node.op === '||')
        return toBoolean(evaluate(node.left, facts)) || toBoolean(evaluate(node.right, facts));
      const left = evaluate(node.left, facts);
      const right = evaluate(node.right, facts);
      if (node.op === 'in') {
        const list = Array.isArray(right) ? right : [toNumber(right)];
        return list.includes(toNumber(left));
      }
      const a = toNumber(left);
      const b = toNumber(right);
      switch (node.op) {
        case '==':
          return a === b;
        case '!=':
          return a !== b;
        case '<':
          return a < b;
        case '<=':
          return a <= b;
        case '>':
          return a > b;
        case '>=':
          return a >= b;
        case '+':
          return a + b;
        case '-':
          return a - b;
        case '*':
          return a * b;
        case '/':
          return b === 0 ? Number.NaN : a / b;
        default:
          return b === 0 ? Number.NaN : a % b;
      }
    }
  }
}

const compiled = new Map<string, Node>();

function compile(expression: string): Node {
  const cached = compiled.get(expression);
  if (cached) return cached;
  const tree = parse(expression);
  compiled.set(expression, tree);
  return tree;
}

/** 式が正しいか確かめる（正しくなければ DomainError） */
export function checkFormula(expression: string): void {
  compile(expression);
}

/* ---------- 日付ごとの事実 ---------- */

function factsOf(date: DateOnly, settings: CalendarSettings): DayFacts {
  const value = parseDateOnly(date);
  const year = value.getFullYear();
  const month = value.getMonth() + 1;
  const day = value.getDate();
  const days = new Date(year, month, 0).getDate();
  const workday = isWorkday(date, settings);
  const list = workdaysOfMonth(year, month, settings);
  const index = list.indexOf(date);
  return {
    day,
    month,
    year,
    weekday: value.getDay(),
    week: Math.ceil(day / 7),
    workday,
    // 説明と式の書き方にはあったのに読めなかった「休日」（2026-12-17 に足した）
    offday: !workday,
    holiday: holidayName(date, settings) !== null,
    lastday: day === days,
    workdayno: index + 1,
    workdayfromend: index === -1 ? 0 : list.length - index,
    days,
  };
}

/** 休みに当たったときの扱いを決める前の、ルールに当てはまる日か */
export function matchesDateRule(
  rule: DateRule,
  date: DateOnly,
  settings: CalendarSettings,
): boolean {
  switch (rule.kind) {
    case 'monthDays': {
      const value = parseDateOnly(date);
      const day = value.getDate();
      const last = new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate();
      return rule.days.includes(day) || (day === last && rule.days.includes(MONTH_END));
    }
    case 'workdays':
      return isWorkday(date, settings);
    case 'nthWorkday': {
      const facts = factsOf(date, settings);
      return rule.n > 0 ? facts.workdayno === rule.n : facts.workdayfromend === -rule.n;
    }
    case 'formula':
      return toBoolean(evaluate(compile(rule.expression), factsOf(date, settings)));
  }
}

function shiftOf(rule: DateRule): HolidayShift {
  return rule.kind === 'monthDays' || rule.kind === 'formula' ? rule.shift : 'none';
}

/** 休みに当たったときに動かせる日数の目安（ゴールデンウィークなど長い休みも入るように） */
const SHIFT_MARGIN = 21;

/**
 * ルールで決まる日付のうち、from〜to（両端を含む）にあるもの。
 * first より前の日（予定の開始日より前）と until より後の日は数えない
 */
export function dateRuleDates(
  rule: DateRule,
  from: DateOnly,
  to: DateOnly,
  settings: CalendarSettings,
  first: DateOnly,
  until: DateOnly | null,
): DateOnly[] {
  const shift = shiftOf(rule);
  const margin = shift === 'none' ? 0 : SHIFT_MARGIN;
  let current = parseDateOnly(from);
  current = addDays(current, -margin);
  const end = addDays(parseDateOnly(to), margin);
  const result = new Set<DateOnly>();
  while (current <= end) {
    const date = toDateOnly(current);
    current = addDays(current, 1);
    if (date < first || (until !== null && date > until)) continue;
    let matched: boolean;
    try {
      matched = matchesDateRule(rule, date, settings);
    } catch {
      // 式が壊れていたら、その予定は出さない（保存の前に確かめているので、ふつうは起きない）
      return [];
    }
    if (!matched) continue;
    let target: DateOnly | null = date;
    if (shift !== 'none' && !isWorkday(date, settings)) {
      target =
        shift === 'skip' ? null : nearestWorkday(date, shift === 'before' ? -1 : 1, settings);
    }
    if (target !== null && target >= from && target <= to) result.add(target);
  }
  return [...result].sort((a, b) => a.localeCompare(b));
}

/** ルールを確かめて、正しい形にして返す（正しくなければ DomainError） */
export function validateDateRule(rule: DateRule): DateRule {
  switch (rule.kind) {
    case 'monthDays': {
      const days = [...new Set(rule.days)].filter(
        (day) => Number.isInteger(day) && day >= 1 && day <= MONTH_END,
      );
      if (days.length === 0) throw new DomainError('validation', '日を 1 つ以上選んでください');
      return { kind: 'monthDays', days: days.sort((a, b) => a - b), shift: rule.shift };
    }
    case 'workdays':
      return rule;
    case 'nthWorkday':
      if (!Number.isInteger(rule.n) || rule.n === 0 || Math.abs(rule.n) > 23) {
        throw new DomainError('validation', '何番目の営業日かは 1〜23 で入れてください');
      }
      return rule;
    case 'formula': {
      const expression = rule.expression.trim();
      checkFormula(expression);
      return { kind: 'formula', expression, shift: rule.shift };
    }
  }
}

const SHIFT_LABELS: Record<HolidayShift, string> = {
  none: '',
  before: '（休みなら前の営業日）',
  after: '（休みなら次の営業日）',
  skip: '（休みならなし）',
};

export const HOLIDAY_SHIFT_LABELS: Record<HolidayShift, string> = {
  none: 'そのまま',
  before: '前の営業日にする',
  after: '次の営業日にする',
  skip: 'その回はなし',
};

/** 「毎月 5・15・25 日（休みなら前の営業日）」のような説明 */
export function describeDateRule(rule: DateRule): string {
  switch (rule.kind) {
    case 'monthDays': {
      const days = rule.days.map((day) => (day === MONTH_END ? '月末' : String(day)));
      return `毎月 ${days.join('・')}${rule.days.at(-1) === MONTH_END ? '' : ' 日'}${SHIFT_LABELS[rule.shift]}`;
    }
    case 'workdays':
      return '営業日';
    case 'nthWorkday':
      return rule.n > 0
        ? `毎月 第 ${String(rule.n)} 営業日`
        : rule.n === -1
          ? '毎月 最終営業日'
          : `毎月 月末から ${String(-rule.n)} 番目の営業日`;
    case 'formula':
      return `式「${rule.expression}」${SHIFT_LABELS[rule.shift]}`;
  }
}

/** ルールで決まる、date 以降の最初の n 回（式の確かめの見本に使う） */
export function upcomingDates(
  rule: DateRule,
  date: DateOnly,
  settings: CalendarSettings,
  count: number,
): DateOnly[] {
  const result: DateOnly[] = [];
  let from = date;
  // 1 年分まで探す
  for (let i = 0; i < 12 && result.length < count; i += 1) {
    const to = toDateOnly(addDays(parseDateOnly(from), 30));
    for (const value of dateRuleDates(rule, from, to, settings, date, null)) {
      if (result.length < count && !result.includes(value)) result.push(value);
    }
    from = toDateOnly(addDays(parseDateOnly(to), 1));
  }
  return result;
}

export { MONTH_END };
