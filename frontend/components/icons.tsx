import React from 'react';

const Icon: React.FC<{ size?: number; strokeWidth?: number; className?: string; children: React.ReactNode }> = ({
  size = 20, strokeWidth = 1.6, className, children,
}) => (
  <svg
    aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 20 20"
    fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
  >
    {children}
  </svg>
);

export const Logo = () => <img src="/favicon.svg" alt="" width={30} height={30} />;

export const GiftIcon = () => (
  <Icon>
    <path d="M3.5 8.5h13v8h-13zM2.5 5.5h15v3h-15zM10 5.5v11M10 5.5C8 5.5 6 4.8 6 3.5S9 2 10 5.5c1-3.5 4-3.3 4-2s-2 2-4 2z" />
  </Icon>
);

export const TickIcon = () => (
  <Icon strokeWidth={2.4}><path className="tick" pathLength={1} d="M4.5 10.5l3.8 3.8 7.2-8" /></Icon>
);

export const SpinnerIcon = () => (
  <Icon strokeWidth={2.2} className="animate-spin"><path d="M10 2.5a7.5 7.5 0 1 1-7.5 7.5" /></Icon>
);

export const CloseIcon = () => <Icon strokeWidth={2}><path d="M5 5l10 10M15 5L5 15" /></Icon>;
