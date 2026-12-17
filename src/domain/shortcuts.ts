/** キーボードショートカット一覧に出す内容 */
export interface ShortcutEntry {
  /** 押すキー。配列の中は同時に押すキー、外側の配列は「または」 */
  keys: string[][];
  description: string;
}

export interface ShortcutGroup {
  title: string;
  entries: ShortcutEntry[];
}

/** Ctrl / Cmd のように OS で変わる修飾キーの表示 */
const MOD_KEY = 'Ctrl / ⌘';

/** マウスの操作（一覧ではマウスのアイコンで出す。2026-12-17） */
export const MOUSE_CLICK = 'mouse:click';
export const MOUSE_RIGHT_CLICK = 'mouse:right-click';
export const MOUSE_DRAG = 'mouse:drag';

/** マウスの操作の読み上げ（と、ドラッグの見える文字） */
export const MOUSE_LABELS: Record<string, string> = {
  [MOUSE_CLICK]: 'クリック',
  [MOUSE_RIGHT_CLICK]: '右クリック',
  [MOUSE_DRAG]: 'ドラッグ',
};

export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'どこでも',
    entries: [
      { keys: [[MOD_KEY, 'K']], description: 'コマンドパレットを開く（検索・移動・追加）' },
      { keys: [['Q']], description: 'タスクを追加する（入力欄の外で）' },
      { keys: [[MOD_KEY, '/'], ['?']], description: 'この一覧を開く（? は入力欄の外で）' },
      { keys: [[MOD_KEY, ',']], description: '設定を開く' },
      { keys: [['Esc']], description: 'ダイアログ・パネル・メニューを閉じる' },
      { keys: [['Tab'], ['Shift', 'Tab']], description: '次／前の操作できる部品へ移る' },
    ],
  },
  {
    title: 'コマンドパレット',
    entries: [
      { keys: [['↑'], ['↓']], description: '候補を選ぶ' },
      { keys: [['Enter']], description: '選んだ候補を実行する' },
    ],
  },
  {
    title: '一覧・詳細',
    entries: [
      { keys: [['Enter']], description: '入力を確定する／タスクの詳細を開く' },
      { keys: [['Esc']], description: '入力中の変更を取り消す' },
      { keys: [[MOD_KEY, 'Enter']], description: 'タスクの詳細を保存して閉じる' },
      { keys: [['Space']], description: '完了のチェックを切り替える' },
    ],
  },
  {
    title: 'ボード・カレンダー',
    entries: [
      { keys: [['Space']], description: 'カード・予定を持ち上げる／置く' },
      { keys: [['←'], ['→'], ['↑'], ['↓']], description: '持ち上げたものを動かす' },
      { keys: [['Esc']], description: '動かすのを取り消す' },
    ],
  },
  {
    title: 'カレンダー（マウス）',
    entries: [
      { keys: [[MOUSE_DRAG]], description: '予定を別の日・時刻へ移動する' },
      { keys: [[MOD_KEY, MOUSE_DRAG]], description: '予定を複写する（押したまま落とす）' },
      {
        keys: [[MOUSE_RIGHT_CLICK]],
        description: '予定のメニュー（開く・複製・コピー・色・削除）',
      },
      {
        keys: [[MOUSE_RIGHT_CLICK]],
        description: '日の空いた所：コピーした予定を貼り付ける・予定を作成',
      },
      { keys: [[MOUSE_CLICK]], description: '月の表示の日の空いた所：その日の一覧を開く' },
      { keys: [[MOUSE_DRAG]], description: '週・日の表示の空いた所：時間を選んで予定を作成' },
    ],
  },
  {
    title: 'ノートの一覧',
    entries: [
      { keys: [[MOD_KEY, 'A']], description: 'すべてのノートを選ぶ' },
      { keys: [[MOD_KEY, 'C']], description: '選んだノートをコピーする' },
      { keys: [[MOD_KEY, 'X']], description: '選んだノートを切り取る' },
      {
        keys: [[MOD_KEY, 'V']],
        description: '開いているフォルダへ貼り付ける（コピーは複製、切り取りは移動）',
      },
      {
        keys: [['Delete'], ['Backspace']],
        description: '選んだノートを削除する（「元に戻す」で戻せる）',
      },
      { keys: [['Enter']], description: '選んだ 1 件のノートを開く' },
      { keys: [['F2']], description: '選んだタスク・ノート・フォルダの名前を変える' },
      { keys: [['Esc']], description: '選択を外す' },
    ],
  },
];
