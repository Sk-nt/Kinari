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
