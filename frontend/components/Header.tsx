import React from 'react';
import { View, VIEWS } from '../hooks/useView';
import { Logo } from './icons';

const LABELS: Record<View, string> = {
  overview: 'Overview',
  members: 'Members',
  transactions: 'Transactions',
  dishes: 'Dishes',
};

interface HeaderProps {
  view: View;
  /** Shown while the numbers may be out of date. */
  status: string | null;
  children?: React.ReactNode;
}

const Header: React.FC<HeaderProps> = ({ view, status, children }) => (
  <header className="flex flex-wrap items-center gap-x-9 gap-y-1 pt-6">
    <a href="#overview" className="flex items-center gap-2.5 h-11 text-lg font-bold tracking-[-0.02em]">
      <Logo />APPFUND
    </a>
    <nav aria-label="Main menu" className="flex gap-[26px] max-[860px]:gap-[18px] max-[380px]:gap-2.5 max-[860px]:order-last max-[860px]:w-full">
      {VIEWS.map(name => (
        <a
          key={name} href={`#${name}`} aria-current={view === name ? 'page' : undefined}
          className={`tab relative grid place-items-center h-11 text-[15px] max-[380px]:text-sm font-semibold transition-colors ${view === name ? 'text-ink' : 'text-[#3F4865]'}`}
        >
          {LABELS[name]}
          <span className="tab-bar silk-fill absolute inset-x-0 bottom-[5px] h-[3px] rounded-sm" />
        </a>
      ))}
    </nav>
    <div className="flex items-center gap-3 ml-auto">
      <span role="status">
        {status && (
          <span className="swap block px-3.5 py-1.5 rounded-full bg-white/90 text-sm font-medium text-ink shadow-[0_0_0_1px_rgba(60,40,140,.1)]">
            {status}
          </span>
        )}
      </span>
      {children}
    </div>
  </header>
);

export default Header;
