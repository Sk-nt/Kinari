// JSX を使わない .ts にして、部品以外も書き出せるようにしている（Fast Refresh の lint のため）
import {
  Archive as LuArchive,
  ArchiveArrowUp as LuArchiveArrowUp,
  ArrowDown as LuArrowDown,
  ArrowDownUp as LuArrowDownUp,
  ArrowRight as LuArrowRight,
  ArrowUp as LuArrowUp,
  BookOpen as LuBookOpen,
  Calendar as LuCalendar,
  CalendarCheck as LuCalendarCheck,
  CalendarDays as LuCalendarDays,
  CalendarPlus as LuCalendarPlus,
  CalendarX as LuCalendarX,
  ChartGantt as LuChartGantt,
  Check as LuCheck,
  ChevronDown as LuChevronDown,
  ChevronLeft as LuChevronLeft,
  ChevronRight as LuChevronRight,
  Circle as LuCircle,
  CircleCheck as LuCircleCheck,
  CircleCheckBig as LuCircleCheckBig,
  CircleExclamationPoint as LuCircleExclamationPoint,
  Clock as LuClock,
  Compass as LuCompass,
  CornerLeftUp as LuCornerLeftUp,
  Download as LuDownload,
  FileText as LuFileText,
  Folder as LuFolder,
  FolderOpen as LuFolderOpen,
  Funnel as LuFunnel,
  Inbox as LuInbox,
  Italic as LuItalic,
  Keyboard as LuKeyboard,
  LetterB as LuLetterB,
  List as LuList,
  ListOrdered as LuListOrdered,
  ListTodo as LuListTodo,
  LoaderCircle as LuLoaderCircle,
  Menu as LuMenu,
  Monitor as LuMonitor,
  Moon as LuMoon,
  ClockExclamationPoint as LuClockExclamationPoint,
  PanelLeft as LuPanelLeft,
  PartyPopper as LuPartyPopper,
  Pencil as LuPencil,
  Plus as LuPlus,
  Repeat as LuRepeat,
  RotateCcw as LuRotateCcw,
  Search as LuSearch,
  SearchX as LuSearchX,
  Settings as LuSettings,
  SquareArrowUpRightExit as LuSquareArrowUpRightExit,
  SquareKanban as LuSquareKanban,
  Strikethrough as LuStrikethrough,
  Sparkles as LuSparkles,
  Sun as LuSun,
  TextQuote as LuTextQuote,
  Trash as LuTrash,
  Type as LuType,
  Underline as LuUnderline,
  Undo2 as LuUndo2,
  Upload as LuUpload,
  X as LuX,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';
import { createElement, forwardRef } from 'react';

/**
 * アプリで使うアイコン（Lucide。https://lucide.dev/ 2026-12-16 に Phosphor から置き換え）。
 * 名前はアプリの中で使ってきたもののまま（使う側を変えずに済むように）。
 * 大きさは文字と同じ 1em を基本にして、使う側の size-4 などで決める
 */
/**
 * Lucide は 24px の格子に線の太さ 2 で描かれていて、線が画素にぴったり乗るのは 24px（と 48px）のときだけ。
 * くっきり見えるよう、使う側の大きさ（size-3〜size-5）は 24px、size-8 は 48px で描く（2026-12-16 の依頼）
 */
function enlarge(className: string | undefined): string | undefined {
  return className
    ?.replace(/(^|\s)size-(?:3|3\.5|4|4\.5|5)(?=\s|$)/g, '$1size-6')
    .replace(/(^|\s)size-8(?=\s|$)/g, '$1size-12');
}

function icon(Base: LucideIcon, name: string): LucideIcon {
  const Sized = forwardRef<SVGSVGElement, LucideProps & { 'data-icon-fixed'?: boolean }>(
    ({ className, ...props }, ref) =>
      createElement(Base, {
        ref,
        size: '1em',
        // 小さな札の中など、24px にすると収まらない所は data-icon-fixed で大きさをそのままにする
        className: props['data-icon-fixed'] === undefined ? enlarge(className) : className,
        ...props,
      }),
  );
  Sized.displayName = name;
  return Sized;
}

/** タイムラインのタブ */
export const AlignLeftIcon = /*#__PURE__*/ icon(LuChartGantt, 'AlignLeftIcon');
export const ArchiveIcon = /*#__PURE__*/ icon(LuArchive, 'ArchiveIcon');
export const ArrowCounterClockwiseIcon = /*#__PURE__*/ icon(
  LuRotateCcw,
  'ArrowCounterClockwiseIcon',
);
export const ArrowDownIcon = /*#__PURE__*/ icon(LuArrowDown, 'ArrowDownIcon');
export const ArrowElbowLeftUpIcon = /*#__PURE__*/ icon(LuCornerLeftUp, 'ArrowElbowLeftUpIcon');
export const ArrowRightIcon = /*#__PURE__*/ icon(LuArrowRight, 'ArrowRightIcon');
export const ArrowSquareOutIcon = /*#__PURE__*/ icon(
  LuSquareArrowUpRightExit,
  'ArrowSquareOutIcon',
);
export const ArrowUUpLeftIcon = /*#__PURE__*/ icon(LuUndo2, 'ArrowUUpLeftIcon');
export const ArrowUpIcon = /*#__PURE__*/ icon(LuArrowUp, 'ArrowUpIcon');
export const ArrowsDownUpIcon = /*#__PURE__*/ icon(LuArrowDownUp, 'ArrowsDownUpIcon');
export const BoxArrowUpIcon = /*#__PURE__*/ icon(LuArchiveArrowUp, 'BoxArrowUpIcon');
/** カレンダー（左のアイコンの列） */
export const CalendarBlankIcon = /*#__PURE__*/ icon(LuCalendar, 'CalendarBlankIcon');
export const CalendarCheckIcon = /*#__PURE__*/ icon(LuCalendarCheck, 'CalendarCheckIcon');
export const CalendarDotsIcon = /*#__PURE__*/ icon(LuCalendarDays, 'CalendarDotsIcon');
export const CalendarPlusIcon = /*#__PURE__*/ icon(LuCalendarPlus, 'CalendarPlusIcon');
export const CalendarXIcon = /*#__PURE__*/ icon(LuCalendarX, 'CalendarXIcon');
/** ボードのタブ */
export const CardsIcon = /*#__PURE__*/ icon(LuSquareKanban, 'CardsIcon');
export const CaretDownIcon = /*#__PURE__*/ icon(LuChevronDown, 'CaretDownIcon');
export const CaretLeftIcon = /*#__PURE__*/ icon(LuChevronLeft, 'CaretLeftIcon');
export const CaretRightIcon = /*#__PURE__*/ icon(LuChevronRight, 'CaretRightIcon');
export const CheckCircleIcon = /*#__PURE__*/ icon(LuCircleCheck, 'CheckCircleIcon');
export const CheckIcon = /*#__PURE__*/ icon(LuCheck, 'CheckIcon');
/** タスク（左のアイコンの列） */
export const CheckSquareIcon = /*#__PURE__*/ icon(LuCircleCheckBig, 'CheckSquareIcon');
export const CircleIcon = /*#__PURE__*/ icon(LuCircle, 'CircleIcon');
export const CircleNotchIcon = /*#__PURE__*/ icon(LuLoaderCircle, 'CircleNotchIcon');
export const ClockIcon = /*#__PURE__*/ icon(LuClock, 'ClockIcon');
export const CompassIcon = /*#__PURE__*/ icon(LuCompass, 'CompassIcon');
export const ConfettiIcon = /*#__PURE__*/ icon(LuPartyPopper, 'ConfettiIcon');
export const DownloadSimpleIcon = /*#__PURE__*/ icon(LuDownload, 'DownloadSimpleIcon');
export const FileTextIcon = /*#__PURE__*/ icon(LuFileText, 'FileTextIcon');
export const FolderOpenIcon = /*#__PURE__*/ icon(LuFolderOpen, 'FolderOpenIcon');
export const FolderSimpleIcon = /*#__PURE__*/ icon(LuFolder, 'FolderSimpleIcon');
export const FunnelIcon = /*#__PURE__*/ icon(LuFunnel, 'FunnelIcon');
export const GearSixIcon = /*#__PURE__*/ icon(LuSettings, 'GearSixIcon');
export const KeyboardIcon = /*#__PURE__*/ icon(LuKeyboard, 'KeyboardIcon');
export const ListBulletsIcon = /*#__PURE__*/ icon(LuList, 'ListBulletsIcon');
/** すべてのタスク */
export const ListDashesIcon = /*#__PURE__*/ icon(LuListTodo, 'ListDashesIcon');
/** ≡ のメニュー */
export const ListIcon = /*#__PURE__*/ icon(LuMenu, 'ListIcon');
export const ListNumbersIcon = /*#__PURE__*/ icon(LuListOrdered, 'ListNumbersIcon');
export const MagnifyingGlassIcon = /*#__PURE__*/ icon(LuSearch, 'MagnifyingGlassIcon');
export const MagnifyingGlassMinusIcon = /*#__PURE__*/ icon(LuSearchX, 'MagnifyingGlassMinusIcon');
export const MonitorIcon = /*#__PURE__*/ icon(LuMonitor, 'MonitorIcon');
export const MoonIcon = /*#__PURE__*/ icon(LuMoon, 'MoonIcon');
/** ノート（一覧・検索・関連ノート） */
export const NoteIcon = /*#__PURE__*/ icon(LuBookOpen, 'NoteIcon');
/** ノート（左のアイコンの列） */
export const NotebookIcon = /*#__PURE__*/ icon(LuBookOpen, 'NotebookIcon');
export const PencilSimpleIcon = /*#__PURE__*/ icon(LuPencil, 'PencilSimpleIcon');
export const PlusIcon = /*#__PURE__*/ icon(LuPlus, 'PlusIcon');
export const QuotesIcon = /*#__PURE__*/ icon(LuTextQuote, 'QuotesIcon');
export const RepeatIcon = /*#__PURE__*/ icon(LuRepeat, 'RepeatIcon');
export const SidebarSimpleIcon = /*#__PURE__*/ icon(LuPanelLeft, 'SidebarSimpleIcon');
/** 色の「自動」 */
export const SparklesIcon = /*#__PURE__*/ icon(LuSparkles, 'SparklesIcon');
export const SunIcon = /*#__PURE__*/ icon(LuSun, 'SunIcon');
/** 文字色ボタン（下の色の線は別に描く） */
export const TextAIcon = /*#__PURE__*/ icon(LuType, 'TextAIcon');
export const TextBIcon = /*#__PURE__*/ icon(LuLetterB, 'TextBIcon');
export const TextItalicIcon = /*#__PURE__*/ icon(LuItalic, 'TextItalicIcon');
export const TextStrikethroughIcon = /*#__PURE__*/ icon(LuStrikethrough, 'TextStrikethroughIcon');
export const TextUnderlineIcon = /*#__PURE__*/ icon(LuUnderline, 'TextUnderlineIcon');
export const TrashIcon = /*#__PURE__*/ icon(LuTrash, 'TrashIcon');
export const TrayIcon = /*#__PURE__*/ icon(LuInbox, 'TrayIcon');
export const UploadSimpleIcon = /*#__PURE__*/ icon(LuUpload, 'UploadSimpleIcon');
export const WarningCircleIcon = /*#__PURE__*/ icon(LuCircleExclamationPoint, 'WarningCircleIcon');
/** 期限切れ */
export const WarningOctagonIcon = /*#__PURE__*/ icon(LuClockExclamationPoint, 'WarningOctagonIcon');
export const XIcon = /*#__PURE__*/ icon(LuX, 'XIcon');
