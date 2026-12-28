import React from 'react';
import { formatCurrency } from '../utils/currency';
import { Debtor } from '../utils/debts';
import { SpinnerIcon, TickIcon } from './icons';

export interface Payments {
  /** Amounts from an earlier visit may already be paid, so paying waits for live data. */
  canPay: boolean;
  /** Member whose payment page is being opened. */
  payingId: string | null;
  pay: (debtor: Debtor) => void;
}

interface PayButtonProps {
  debtor: Debtor;
  payments: Payments;
  /** The debt has just been cleared. */
  isPaid?: boolean;
}

const PayButton: React.FC<PayButtonProps> = ({ debtor, payments: { canPay, payingId, pay }, isPaid = false }) => {
  const isPaying = payingId === debtor.id;
  const amount = formatCurrency(debtor.totalDebt);

  return (
    <button
      type="button" onClick={() => pay(debtor)} disabled={!canPay || payingId !== null || isPaid}
      aria-label={isPaid ? `${debtor.name} has paid` : `Pay ${amount} for ${debtor.name}`}
      title={canPay ? undefined : 'Checking the latest amount'}
      className={`pill-dark flex-none grid place-items-center h-11 rounded-full text-sm font-semibold whitespace-nowrap overflow-hidden tabular-nums ${isPaying || isPaid ? 'w-11' : 'w-[132px]'} ${canPay ? '' : 'opacity-50'}`}
    >
      {isPaid ? <TickIcon /> : isPaying ? <SpinnerIcon /> : <span>Pay {amount}</span>}
    </button>
  );
};

export default PayButton;
