/**
 * SIWES Placements logo mark: a bridge — school to workplace.
 * Chosen by Joel 2026-12-29 over path-S, verified-pin, and open-door
 * concepts. Keep in sync with app/icon.svg (favicon).
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill="#14532d" />
      <path
        d="M10 42 Q32 18 54 42"
        fill="none"
        stroke="#ffffff"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M18 36v10M32 30v16M46 36v10"
        stroke="#ffffff"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M10 50h44" stroke="#86efac" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
