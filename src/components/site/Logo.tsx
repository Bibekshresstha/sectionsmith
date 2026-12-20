export function LogoMark({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="16" height="16" rx="3" fill="none" stroke="var(--ss-accent)" strokeWidth="1.5" />
      <path d="M5 6.5h8M5 9h5M5 11.5h6.5" stroke="var(--ss-text)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
