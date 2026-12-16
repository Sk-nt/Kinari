import type { DateRule, HolidayShift } from '../../domain/types';

/** 繰り返しの欄で選べる、日付のルールの種類 */
export type RuleKind = DateRule['kind'];

export const RULE_KIND_LABELS: Record<RuleKind, string> = {
  monthDays: '毎月 指定した日…（5 のつく日など）',
  workdays: '営業日（休みの曜日・祝日・会社の休みを除く）',
  nthWorkday: '毎月 第 n 営業日…',
  formula: '式で指定…',
};

/** 入力中のルール（種類ごとの値をまとめて持ち、種類を切り替えても消えないようにする） */
export interface RuleDraft {
  days: number[];
  shift: HolidayShift;
  n: number;
  fromEnd: boolean;
  expression: string;
}

export const EMPTY_RULE_DRAFT: RuleDraft = {
  days: [],
  shift: 'none',
  n: 1,
  fromEnd: false,
  expression: '',
};

export function draftOf(rule: DateRule | null): RuleDraft {
  if (rule === null) return EMPTY_RULE_DRAFT;
  switch (rule.kind) {
    case 'monthDays':
      return { ...EMPTY_RULE_DRAFT, days: rule.days, shift: rule.shift };
    case 'workdays':
      return EMPTY_RULE_DRAFT;
    case 'nthWorkday':
      return { ...EMPTY_RULE_DRAFT, n: Math.abs(rule.n), fromEnd: rule.n < 0 };
    case 'formula':
      return { ...EMPTY_RULE_DRAFT, expression: rule.expression, shift: rule.shift };
  }
}

export function ruleOf(kind: RuleKind, draft: RuleDraft): DateRule {
  switch (kind) {
    case 'monthDays':
      return { kind, days: draft.days, shift: draft.shift };
    case 'workdays':
      return { kind };
    case 'nthWorkday':
      return { kind, n: draft.fromEnd ? -draft.n : draft.n };
    case 'formula':
      return { kind, expression: draft.expression, shift: draft.shift };
  }
}
