import type { ReactNode } from "react";

type IconProps = { size?: string };

// Hidden from screen readers: words or a label next to each icon say the same.
function Icon({ size = "size-6", children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`${size} shrink-0`}
    >
      {children}
    </svg>
  );
}

export function CrownIcon() {
  return (
    <Icon>
      <path d="m3 6 5 5 4-7 4 7 5-5-2 10H5zM6 20h12" />
    </Icon>
  );
}

export function CheckIcon({ size }: IconProps) {
  return (
    <Icon size={size}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </Icon>
  );
}

export function CrossIcon() {
  return (
    <Icon>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  );
}

export function ChevronDownIcon({ size }: IconProps) {
  return (
    <Icon size={size}>
      <path d="M6 9l6 6 6-6" />
    </Icon>
  );
}

export function SoundOnIcon() {
  return (
    <Icon>
      <path d="M4 9.5h3l5-4v13l-5-4H4z" />
      <path d="M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11" />
    </Icon>
  );
}

export function SoundOffIcon() {
  return (
    <Icon>
      <path d="M4 9.5h3l5-4v13l-5-4H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </Icon>
  );
}

export function GlobeIcon({ size }: IconProps) {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c-3.5 3.5-3.5 14.5 0 18M12 3c3.5 3.5 3.5 14.5 0 18" />
    </Icon>
  );
}

export function ChatIcon({ size }: IconProps) {
  return (
    <Icon size={size}>
      <path d="M4 6.5A2.5 2.5 0 016.5 4h11A2.5 2.5 0 0120 6.5v7a2.5 2.5 0 01-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 014 13.5z" />
    </Icon>
  );
}

export function SpinnerIcon({ size }: IconProps) {
  return (
    <Icon size={size}>
      <path d="M12 3a9 9 0 109 9" />
    </Icon>
  );
}

export function ClockIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  );
}
