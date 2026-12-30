import { useId } from "react";
import { cn } from "@/lib/utils";

interface Props {
  className?: string;
}

/**
 * Sport IQ mark: a rounded badge in the theme's primary colour with a white pulse line.
 * Drawn as SVG so it stays sharp at any size and follows the user's colour theme.
 * Matches the app icons in /public (icon.svg, icon-192.png, icon-512.png).
 */
export const VitalLogo = ({ className }: Props) => {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label="Sport IQ" className={cn(className)} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="hsl(var(--primary))" />
          <stop offset="100%" stopColor="hsl(var(--primary) / 0.82)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id}-bg)`} />
      <path
        d="M11 34h10l5-11 8 22 6-14 3 3h10"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
