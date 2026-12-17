/** ロゴのマーク：濃紺の角丸の四角に、2 本の線の白いチェック（アプリのアイコンと同じ形） */
export function LogoMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 50 50" className={`${className} shrink-0`}>
      <rect width="50" height="50" rx="10" fill="#101828" />
      <g stroke="#fff" strokeWidth="3.6" strokeLinecap="round" fill="none">
        <path d="M12.5 25 19 33.5" />
        <path d="M26 29.5 36.5 16" />
      </g>
    </svg>
  );
}
