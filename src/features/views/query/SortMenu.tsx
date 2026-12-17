import * as Popover from '@radix-ui/react-popover';
import {
  ArrowsDownUpIcon as ArrowUpDown,
  PlusIcon as Plus,
  TrashIcon as Trash,
  XIcon as X,
} from '../../../components/icons';
import { useId } from 'react';
import { Button } from '../../../components/ui/Button';
import { COLUMN_LABELS } from '../../../domain/columns';
import type { SortDirection, SortRule } from '../../../domain/types';
import { cx } from '../../../lib/cx';
import {
  CLEAR_BUTTON_CLASS,
  CLOSE_BUTTON_CLASS,
  REMOVE_ROW_BUTTON_CLASS,
} from './queryButtonClasses';
import { DIRECTION_LABELS, QUERY_FIELDS } from './queryLabels';

const controlClass = 'min-h-8 rounded-md border border-line bg-paper-raised px-2 text-sm text-ink';

/** 並び替え（上の条件から順に比べる） */
export function SortMenu({
  sorts,
  onChange,
}: {
  sorts: readonly SortRule[];
  onChange: (sorts: SortRule[]) => void;
}) {
  const headingId = useId();
  const unused = QUERY_FIELDS.filter((field) => !sorts.some((s) => s.field === field));

  return (
    <Popover.Root>
      {/* 並び替えがあるときは、ボタンの右端の × で解除できる */}
      <div className="inline-flex">
        <Popover.Trigger asChild>
          <Button
            variant={sorts.length > 0 ? 'primary' : 'secondary'}
            className={cx(sorts.length > 0 && 'rounded-r-none')}
          >
            <ArrowUpDown aria-hidden="true" className="size-4" />
            {sorts.length > 0 ? `並び替え（${String(sorts.length)}）` : '並び替え'}
          </Button>
        </Popover.Trigger>
        {sorts.length > 0 && (
          <button
            type="button"
            aria-label="並び替えを解除"
            title="並び替えを解除"
            onClick={() => {
              onChange([]);
            }}
            className={CLEAR_BUTTON_CLASS}
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          aria-labelledby={headingId}
          className="z-30 w-[min(28rem,calc(100vw-1.5rem))] space-y-3 rounded-lg bg-paper-raised p-3 shadow-xl ring-1 ring-line focus:outline-none"
        >
          <div className="flex items-center justify-between gap-2">
            <p id={headingId} className="text-xs font-medium text-ink-muted">
              並び替え（上の条件から順に比べる）
            </p>
            <Popover.Close aria-label="並び替えの設定を閉じる" className={CLOSE_BUTTON_CLASS}>
              <X aria-hidden="true" className="size-4" />
            </Popover.Close>
          </div>
          {sorts.length === 0 && (
            <p className="text-sm text-ink-muted">
              並び替えはまだありません。追加するまでは、手で並べた順（ボードで動かした順）です。
            </p>
          )}
          <ol className="space-y-2">
            {sorts.map((sort, index) => {
              const n = String(index + 1);
              return (
                <li key={sort.field} className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={sort.field}
                    aria-label={`並び替え ${n} の項目`}
                    onChange={(event) => {
                      const field = QUERY_FIELDS.find((f) => f === event.target.value);
                      if (!field) return;
                      onChange(sorts.map((s, i) => (i === index ? { ...s, field } : s)));
                    }}
                    className={controlClass}
                  >
                    {QUERY_FIELDS.filter(
                      (field) => field === sort.field || !sorts.some((s) => s.field === field),
                    ).map((field) => (
                      <option key={field} value={field}>
                        {COLUMN_LABELS[field]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sort.direction}
                    aria-label={`並び替え ${n} の向き`}
                    onChange={(event) => {
                      const direction: SortDirection =
                        event.target.value === 'desc' ? 'desc' : 'asc';
                      onChange(sorts.map((s, i) => (i === index ? { ...s, direction } : s)));
                    }}
                    className={controlClass}
                  >
                    <option value="asc">{DIRECTION_LABELS.asc}</option>
                    <option value="desc">{DIRECTION_LABELS.desc}</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`並び替え ${n} を削除`}
                    onClick={() => {
                      onChange(sorts.filter((_, i) => i !== index));
                    }}
                    title="この並び替えを削除"
                    className={REMOVE_ROW_BUTTON_CLASS}
                  >
                    <Trash aria-hidden="true" className="size-4" />
                  </button>
                </li>
              );
            })}
          </ol>
          {unused[0] !== undefined && (
            <Button
              variant="ghost"
              onClick={() => {
                const field = unused[0];
                if (field) onChange([...sorts, { field, direction: 'asc' }]);
              }}
            >
              <Plus aria-hidden="true" className="size-4" />
              並び替えを追加
            </Button>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
