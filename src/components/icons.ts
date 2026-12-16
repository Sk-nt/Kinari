import {
  ArchiveIcon as PhArchive,
  ArrowCounterClockwiseIcon as PhArrowCounterClockwise,
  ArrowDownIcon as PhArrowDown,
  ArrowElbowLeftUpIcon as PhArrowElbowLeftUp,
  ArrowRightIcon as PhArrowRight,
  ArrowSquareOutIcon as PhArrowSquareOut,
  ArrowUUpLeftIcon as PhArrowUUpLeft,
  ArrowUpIcon as PhArrowUp,
  ArrowsDownUpIcon as PhArrowsDownUp,
  BoxArrowUpIcon as PhBoxArrowUp,
  CalendarBlankIcon as PhCalendarBlank,
  CalendarCheckIcon as PhCalendarCheck,
  CalendarDotsIcon as PhCalendarDots,
  CalendarPlusIcon as PhCalendarPlus,
  CalendarXIcon as PhCalendarX,
  CardsIcon as PhCards,
  CaretDownIcon as PhCaretDown,
  CaretLeftIcon as PhCaretLeft,
  CaretRightIcon as PhCaretRight,
  CheckIcon as PhCheck,
  CheckSquareIcon as PhCheckSquare,
  CircleNotchIcon as PhCircleNotch,
  ClockIcon as PhClock,
  CompassIcon as PhCompass,
  ConfettiIcon as PhConfetti,
  DownloadSimpleIcon as PhDownloadSimple,
  FileTextIcon as PhFileText,
  FolderOpenIcon as PhFolderOpen,
  FolderSimpleIcon as PhFolderSimple,
  FunnelIcon as PhFunnel,
  GearSixIcon as PhGearSix,
  KeyboardIcon as PhKeyboard,
  NotebookIcon as PhNotebook,
  ListIcon as PhList,
  ListBulletsIcon as PhListBullets,
  ListDashesIcon as PhListDashes,
  ListNumbersIcon as PhListNumbers,
  ListChecksIcon as PhListChecks,
  MagnifyingGlassIcon as PhMagnifyingGlass,
  MagnifyingGlassMinusIcon as PhMagnifyingGlassMinus,
  MonitorIcon as PhMonitor,
  MoonIcon as PhMoon,
  PencilSimpleIcon as PhPencilSimple,
  PlusIcon as PhPlus,
  RepeatIcon as PhRepeat,
  SidebarSimpleIcon as PhSidebarSimple,
  SlidersHorizontalIcon as PhSlidersHorizontal,
  SunIcon as PhSun,
  TagIcon as PhTag,
  TrashIcon as PhTrash,
  TrayIcon as PhTray,
  UploadSimpleIcon as PhUploadSimple,
  WarningCircleIcon as PhWarningCircle,
  WarningOctagonIcon as PhWarningOctagon,
  XIcon as PhX,
  type Icon,
  type IconProps,
  QuotesIcon as PhQuotes,
  TextBIcon as PhTextB,
  TextItalicIcon as PhTextItalic,
  TextStrikethroughIcon as PhTextStrikethrough,
  TextUnderlineIcon as PhTextUnderline,
} from '@phosphor-icons/react';
// JSX を使わない .ts にして、部品以外も書き出せるようにしている（Fast Refresh の lint のため）
import { createElement, forwardRef } from 'react';

/**
 * アプリで使うアイコン（Phosphor Icons）。
 *
 * Phosphor は 256 の格子で描かれていて、16px で表示すると線の縁がピクセルの境目にまたがり、
 * にじんで見えるアイコンがある。そうしたアイコンは viewBox を 8（16px で 0.5px）ずらして、
 * 線がピクセルにぴったり乗るようにする。ずらす量は、各アイコンを 16px で描いて
 * 中間色のピクセルがいちばん少なくなる向きを測って決めた（32px では 1px ずれるだけで、くっきりのまま）
 */
function aligned(Base: Icon, x: number, y: number, name: string): Icon {
  const Shifted = forwardRef<SVGSVGElement, IconProps>((props, ref) =>
    createElement(Base, { ref, viewBox: `${String(x)} ${String(y)} 256 256`, ...props }),
  );
  Shifted.displayName = name;
  return Shifted;
}

/** 16px の格子に合わせて描き直したアイコンを作る（Phosphor のアイコンと同じように使える） */
function gridIcon(name: string, d: string, fillRule: 'nonzero' | 'evenodd' = 'nonzero'): Icon {
  const icon: Icon = forwardRef<SVGSVGElement, IconProps>(
    // Phosphor 専用の指定（太さ・大きさなど）は使わないので、svg に渡さない
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ({ weight, size, color, mirrored, alt, ...props }, ref) =>
      createElement(
        'svg',
        {
          ref,
          xmlns: 'http://www.w3.org/2000/svg',
          width: '1em',
          height: '1em',
          viewBox: '0 0 256 256',
          fill: 'currentColor',
          ...props,
        },
        createElement('path', { d, fillRule }),
      ),
  );
  icon.displayName = name;
  return icon;
}

/**
 * 丸の輪（2〜14px、太さ 1px）。本当の円は 16px だと縁がすべてにじむ（Phosphor の Circle で 8 割以上）ので、
 * 角を大きく丸めた四角にして、上下左右の辺を画素にそろえた（にじみは角の部分だけ、約 6 割）
 */
const RING_PATH =
  'M96,32H160A64,64,0,0,1,224,96V160A64,64,0,0,1,160,224H96A64,64,0,0,1,32,160V96A64,64,0,0,1,96,32Z' +
  'M96,48A48,48,0,0,0,48,96V160A48,48,0,0,0,96,208H160A48,48,0,0,0,208,160V96A48,48,0,0,0,160,48Z';
/** 輪の中のチェック（Phosphor の CheckCircle と同じ形） */
const RING_CHECK_PATH =
  'M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34Z';

export const CircleIcon = gridIcon('CircleIcon', RING_PATH, 'evenodd');
export const CheckCircleIcon = gridIcon('CheckCircleIcon', RING_PATH + RING_CHECK_PATH, 'evenodd');

/**
 * Phosphor の align-left を、16px の格子に合わせて描き直したもの（タイムラインのタブ）。
 * 元の形は 2 つの棒の高さが 4.5px で縁が半ピクセルにかかり、16px では横線がにじむため、
 * 棒の高さを 4px にして縁をすべて整数ピクセルに乗せた（見た目の形はほぼ同じ）
 */
const ALIGN_LEFT_PATH =
  'M40,32A8,8,0,0,1,48,40V216A8,8,0,0,1,32,216V40A8,8,0,0,1,40,32Z' +
  'M80,48H176A16,16,0,0,1,192,64V96A16,16,0,0,1,176,112H80A16,16,0,0,1,64,96V64A16,16,0,0,1,80,48ZM80,64V96H176V64Z' +
  'M80,144H208A16,16,0,0,1,224,160V192A16,16,0,0,1,208,208H80A16,16,0,0,1,64,192V160A16,16,0,0,1,80,144ZM80,160V192H208V160Z';

export const AlignLeftIcon: Icon = forwardRef<SVGSVGElement, IconProps>(
  // Phosphor 専用の指定（太さ・大きさなど）は使わないので、svg に渡さない
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ({ weight, size, color, mirrored, alt, ...props }, ref) =>
    createElement(
      'svg',
      {
        ref,
        xmlns: 'http://www.w3.org/2000/svg',
        width: '1em',
        height: '1em',
        viewBox: '0 0 256 256',
        fill: 'currentColor',
        ...props,
      },
      createElement('path', { d: ALIGN_LEFT_PATH }),
    ),
);
AlignLeftIcon.displayName = 'AlignLeftIcon';

/**
 * ノートのアイコン：右下を折った紙と 3 本の行。Phosphor の Note は 16px だと行と折り目が半ピクセルに
 * かかってにじむので、16px の格子（256 の 16 単位 = 1px）に合わせて描き直した。
 * 外枠は 2〜14px、行は 5・7・9px の高さ 1px、折り目は 10px から。にじむのは折り目の斜めの線だけ（16px で 6 画素）
 */
const NOTE_PATH =
  // 外枠（右下を斜めに切り落とした紙）
  'M48,32H208Q224,32,224,48V176L176,224H48Q32,224,32,208V48Q32,32,48,32Z' +
  // 内側をくり抜く（右下は折り目の L 字を残す）
  'M48,48V208H160V176Q160,160,176,160H208V48Z' +
  // 折り目と斜めの線の間の三角をくり抜く
  'M176,176H201L176,201Z' +
  // 行（2 本の長い行と、折り目の手前で終わる短い行）
  'M80,80H176V96H80Z' +
  'M80,112H176V128H80Z' +
  'M80,144H128V160H80Z';

export const NoteIcon: Icon = forwardRef<SVGSVGElement, IconProps>(
  // Phosphor 専用の指定（太さ・大きさなど）は使わないので、svg に渡さない
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ({ weight, size, color, mirrored, alt, ...props }, ref) =>
    createElement(
      'svg',
      {
        ref,
        xmlns: 'http://www.w3.org/2000/svg',
        width: '1em',
        height: '1em',
        viewBox: '0 0 256 256',
        fill: 'currentColor',
        ...props,
      },
      createElement('path', { d: NOTE_PATH, fillRule: 'evenodd' }),
    ),
);
NoteIcon.displayName = 'NoteIcon';
export const ArchiveIcon = PhArchive;
export const ArrowCounterClockwiseIcon = PhArrowCounterClockwise;
export const ArrowDownIcon = aligned(PhArrowDown, -8, 0, 'ArrowDownIcon');
export const ArrowElbowLeftUpIcon = aligned(PhArrowElbowLeftUp, 0, -8, 'ArrowElbowLeftUpIcon');
// 上向きの矢印（-8,-8 で輪郭が画素にそろう）を 90 度回した形なので、同じだけずらす
export const ArrowRightIcon = aligned(PhArrowRight, -8, -8, 'ArrowRightIcon');
export const ArrowSquareOutIcon = PhArrowSquareOut;
export const ArrowUUpLeftIcon = aligned(PhArrowUUpLeft, -8, 0, 'ArrowUUpLeftIcon');
export const ArrowUpIcon = aligned(PhArrowUp, -8, -8, 'ArrowUpIcon');
export const ArrowsDownUpIcon = aligned(PhArrowsDownUp, -8, -8, 'ArrowsDownUpIcon');
export const BoxArrowUpIcon = PhBoxArrowUp;
export const CalendarBlankIcon = PhCalendarBlank;
export const CalendarCheckIcon = PhCalendarCheck;
export const CalendarDotsIcon = PhCalendarDots;
export const CalendarPlusIcon = PhCalendarPlus;
export const CalendarXIcon = PhCalendarX;
export const CardsIcon = aligned(PhCards, -8, -8, 'CardsIcon');
export const CaretDownIcon = PhCaretDown;
export const CaretLeftIcon = aligned(PhCaretLeft, -8, -8, 'CaretLeftIcon');
export const CaretRightIcon = aligned(PhCaretRight, -8, -8, 'CaretRightIcon');
export const CheckIcon = aligned(PhCheck, -8, 0, 'CheckIcon');
export const CircleNotchIcon = aligned(PhCircleNotch, 0, -8, 'CircleNotchIcon');
export const ClockIcon = aligned(PhClock, -8, 0, 'ClockIcon');
export const CompassIcon = aligned(PhCompass, 0, -8, 'CompassIcon');
export const ConfettiIcon = aligned(PhConfetti, 0, -8, 'ConfettiIcon');
export const DownloadSimpleIcon = aligned(PhDownloadSimple, 0, -8, 'DownloadSimpleIcon');
export const FileTextIcon = aligned(PhFileText, -8, -8, 'FileTextIcon');
export const FolderOpenIcon = aligned(PhFolderOpen, -8, -8, 'FolderOpenIcon');
// 縦の辺（24〜40・216〜232）と上下の辺（72〜88・200〜216）が半ピクセルにかかるので、両方 8 ずらす
export const FolderSimpleIcon = aligned(PhFolderSimple, -8, -8, 'FolderSimpleIcon');
export const FunnelIcon = aligned(PhFunnel, 0, -8, 'FunnelIcon');
export const GearSixIcon = PhGearSix;
export const KeyboardIcon = PhKeyboard;
export const NotebookIcon = PhNotebook;
export const CheckSquareIcon = PhCheckSquare;
export const ListIcon = aligned(PhList, 0, -8, 'ListIcon');
// 行の上下の辺（56〜72 など）と右端が半ピクセルにかかるので、両方 8 ずらす（にじみ 33%）
export const ListDashesIcon = aligned(PhListDashes, -8, -8, 'ListDashesIcon');
export const QuotesIcon = aligned(PhQuotes, -8, -8, 'QuotesIcon');
// 書式ボタンの文字。16px で文字の上端を 3px（I だけ 4px）、下端（ベースライン）を 13px にそろえ、
// その中でにじむ画素がいちばん少ないずらし方を選んだ（下線の U は線だけ 1px 下に出る）
export const TextBIcon = aligned(PhTextB, -8, -16, 'TextBIcon');
export const TextItalicIcon = aligned(PhTextItalic, 0, -16, 'TextItalicIcon');
export const TextUnderlineIcon = aligned(PhTextUnderline, 0, -8, 'TextUnderlineIcon');
export const TextStrikethroughIcon = aligned(PhTextStrikethrough, -8, -8, 'TextStrikethroughIcon');
/** 文字色ボタンの「A」（Phosphor の text-a-underline から下線を除いた形。下線は色の見本として別に描く） */
export const TextAIcon = aligned(
  gridIcon(
    'TextAGlyph',
    'M60.59,175.24a8,8,0,0,0,10.65-3.83L87.9,136h80.2l16.66,35.41a8,8,0,1,0,14.48-6.82l-64-136a8,8,0,0,0-14.48,0l-64,136A8,8,0,0,0,60.59,175.24ZM128,50.79,160.57,120H95.43Z',
  ),
  -8,
  -40,
  'TextAIcon',
);
// 書式ボタン用。ずらし方は 16px で測って、にじむ画素がいちばん少ないもの（箇条書き 36%、番号 49%）
export const ListBulletsIcon = aligned(PhListBullets, -8, -8, 'ListBulletsIcon');
export const ListNumbersIcon = aligned(PhListNumbers, 0, -8, 'ListNumbersIcon');
export const ListChecksIcon = aligned(PhListChecks, 0, -8, 'ListChecksIcon');
export const MagnifyingGlassIcon = aligned(PhMagnifyingGlass, 0, -8, 'MagnifyingGlassIcon');
export const MagnifyingGlassMinusIcon = aligned(
  PhMagnifyingGlassMinus,
  0,
  -8,
  'MagnifyingGlassMinusIcon',
);
export const MonitorIcon = aligned(PhMonitor, -8, -8, 'MonitorIcon');
export const MoonIcon = PhMoon;
export const PencilSimpleIcon = PhPencilSimple;
export const PlusIcon = aligned(PhPlus, -8, -8, 'PlusIcon');
export const RepeatIcon = aligned(PhRepeat, -8, -8, 'RepeatIcon');
export const SidebarSimpleIcon = aligned(PhSidebarSimple, -8, -8, 'SidebarSimpleIcon');
export const SlidersHorizontalIcon = aligned(PhSlidersHorizontal, -8, -8, 'SlidersHorizontalIcon');
export const SunIcon = aligned(PhSun, -8, -8, 'SunIcon');
export const TagIcon = aligned(PhTag, -8, 0, 'TagIcon');
export const TrashIcon = PhTrash;
export const TrayIcon = PhTray;
export const UploadSimpleIcon = aligned(PhUploadSimple, 0, -8, 'UploadSimpleIcon');
export const WarningCircleIcon = aligned(PhWarningCircle, -8, 0, 'WarningCircleIcon');
export const WarningOctagonIcon = aligned(PhWarningOctagon, -8, -8, 'WarningOctagonIcon');
export const XIcon = PhX;
