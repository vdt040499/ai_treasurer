import { useCallback, useState } from 'react';
import { createPaymentLink } from '../services/paymentService';
import { Debtor } from '../utils/debts';

/** Opens the PayOS checkout for everything a member owes. */
export const usePayment = (onError: (message: string) => void) => {
  const [payingId, setPayingId] = useState<string | null>(null);

  const pay = useCallback(async (debtor: Debtor) => {
    setPayingId(debtor.id);
    try {
      const { checkoutUrl } = await createPaymentLink({
        amount: debtor.totalDebt,
        description: `${debtor.name} chuyển`,
        user_id: Number(debtor.id),
      });
      // Browsers may block a new tab that opens after a request; then use this one
      if (!window.open(checkoutUrl, '_blank')) window.location.assign(checkoutUrl);
    } catch (error) {
      console.error('Error creating payment link:', error);
      onError('The payment page could not be opened. Please try again.');
    } finally {
      setPayingId(null);
    }
  }, [onError]);

  return { payingId, pay };
};
