import { describe, expect, it } from 'vitest';
import { evaluateFormula, formulaDateSerial } from './formula';
import { DEFAULT_CALENDAR_SETTINGS } from './workdays';

const settings = DEFAULT_CALENDAR_SETTINGS;
const value = (expression: string, date = '2026-12-17') =>
  evaluateFormula(expression, date, settings);

describe('スプレッドシートの形の式', () => {
  it('日付はスプレッドシートと同じシリアル値', () => {
    expect(formulaDateSerial('2026-12-17')).toBe(46373);
    expect(value('=D')).toBe(46373);
    expect(value('=DATE(2026,12,17)')).toBe(46373);
    // 月をこえた日は次の月へ進む
    expect(value('=DATE(2026,12,32)=DATE(2027,1,1)')).toBe(true);
  });

  it('日付の関数', () => {
    expect(value('=DAY(D)')).toBe(17);
    expect(value('=MONTH(D)')).toBe(12);
    expect(value('=YEAR(D)')).toBe(2026);
    // 2026-12-17 は木曜
    expect(value('=WEEKDAY(D)')).toBe(5);
    expect(value('=WEEKDAY(D,2)')).toBe(4);
    expect(value('=WEEKDAY(D,3)')).toBe(3);
    expect(value('=EOMONTH(D,0)=DATE(2026,12,31)')).toBe(true);
    expect(value('=EOMONTH(D,2)=DATE(2027,2,28)')).toBe(true);
    expect(value('=EDATE(DATE(2027,3,31),-1)=DATE(2027,2,28)')).toBe(true);
    expect(value('=DAYS(DATE(2027,1,1),D)')).toBe(15);
  });

  it('営業日の関数は、設定の休み（土日・祝日）に従う', () => {
    // 金曜（12/18）の次の営業日は月曜（12/21）
    expect(value('=WORKDAY(DATE(2026,12,18),1)=DATE(2026,12,21)')).toBe(true);
    expect(value('=WORKDAY(DATE(2026,12,21),-1)=DATE(2026,12,18)')).toBe(true);
    // 11/3（文化の日）は営業日でない
    expect(value('=WORKDAY(DATE(2026,11,2),1)=DATE(2026,11,4)')).toBe(true);
    expect(value('=NETWORKDAYS(DATE(2026,12,1),DATE(2026,12,31))')).toBe(23);
    expect(value('=NETWORKDAYS(DATE(2026,12,31),DATE(2026,12,1))')).toBe(-23);
    expect(value('=ISHOLIDAY(DATE(2026,11,3))')).toBe(true);
    expect(value('=ISHOLIDAY(D)')).toBe(false);
  });

  it('条件・数の関数と演算子', () => {
    expect(value('=AND(TRUE,1,DAY(D)=17)')).toBe(true);
    expect(value('=OR(FALSE,0)')).toBe(false);
    expect(value('=NOT(DAY(D)=1)')).toBe(true);
    expect(value('=IF(DAY(D)>10,7,1)')).toBe(7);
    expect(value('=IF(DAY(D)<10,7)')).toBe(false);
    expect(value('=MOD(-3,14)')).toBe(11);
    expect(value('=ROUNDUP(2.1,0)')).toBe(3);
    expect(value('=ROUNDDOWN(2.9,0)')).toBe(2);
    expect(value('=ROUND(2.5,0)')).toBe(3);
    expect(value('=INT(-1.5)')).toBe(-2);
    expect(value('=MIN(3,1,2)+MAX(3,1,2)')).toBe(4);
    expect(value('=(1+2)*3-4/2')).toBe(7);
    expect(value('=DAY(D)<>17')).toBe(false);
  });

  it('先頭の = は省けて、小文字・全角でも読める', () => {
    expect(value('DAY(D)')).toBe(17);
    expect(value('=day(d)')).toBe(17);
    expect(value('＝ＤＡＹ（Ｄ）')).toBe(17);
  });
});
