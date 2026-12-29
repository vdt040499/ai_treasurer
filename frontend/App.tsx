import React, { useCallback, useEffect, useMemo, useState } from 'react';
import BillScanButton from './components/BillScanButton';
import DuckRaceButton from './components/DuckRaceButton';
import Header from './components/Header';
import LoadingPage from './components/LoadingPage';
import Notice, { NoticeMessage } from './components/Notice';
import { Payments } from './components/PayButton';
import Ribbon from './components/Ribbon';
import DishesPage from './components/pages/DishesPage';
import MembersPage from './components/pages/MembersPage';
import OverviewPage from './components/pages/OverviewPage';
import TransactionsPage from './components/pages/TransactionsPage';
import { FEATURES } from './config/features';
import { fillChoices, getDishes, getDishOrders, getSuggestions } from './data/dishes';
import { useDashboard } from './hooks/useDashboard';
import { usePayment } from './hooks/usePayment';
import { useView, View } from './hooks/useView';
import { DashboardData } from './types';
import { getDebtors } from './utils/debts';
import { getMonthFlows } from './utils/monthFlow';
import { toTransactionItem } from './utils/transactions';

/** PayOS sends people back to /?status=success or /?status=cancelled. */
const readPaymentResult = (): NoticeMessage | null => {
  const status = new URLSearchParams(window.location.search).get('status');
  if (status === 'success') return { text: 'Thank you! Your payment will show here in a minute or so.' };
  if (status === 'cancelled') return { text: 'The payment was cancelled. Nothing was charged.' };
  return null;
};

interface PagesProps {
  view: View;
  data: DashboardData;
  updatedAt: number | null;
  payments: Payments;
}

const Pages: React.FC<PagesProps> = ({ view, data, updatedAt, payments }) => {
  const { year, stats, members, transactions } = data;
  const [openedDishId, setOpenedDishId] = useState<string | null>(null);

  const debtors = useMemo(() => getDebtors(members), [members]);
  const flows = useMemo(() => getMonthFlows(data), [data]);
  const items = useMemo(() => transactions.map(toTransactionItem), [transactions]);
  const photos = useMemo(() => new Map(members.map(({ id, avatar }) => [id, avatar])), [members]);
  const dishes = useMemo(() => getDishes(getDishOrders(data)), [data]);
  const choices = useMemo(() => fillChoices(dishes), [dishes]);
  const suggestions = useMemo(() => getSuggestions(choices), [choices]);

  const openDish = useCallback((dishId: string) => {
    setOpenedDishId(dishId);
    window.location.hash = 'dishes';
  }, []);

  switch (view) {
    case 'members':
      return <MembersPage year={year} members={members} debtors={debtors} payments={payments} updatedAt={updatedAt} />;
    case 'transactions':
      return <TransactionsPage transactions={transactions} items={items} flows={flows} members={members} photos={photos} />;
    case 'dishes':
      return <DishesPage dishes={dishes} choices={choices} openedId={openedDishId} />;
    default:
      return (
        <OverviewPage
          stats={stats} flows={flows} members={members} debtors={debtors} payments={payments}
          items={items} photos={photos} suggestions={suggestions} onOpenDish={openDish}
        />
      );
  }
};

const App: React.FC = () => {
  const { data, updatedAt, isFresh, hasError, refresh } = useDashboard();
  const view = useView();
  const [notice, setNotice] = useState(readPaymentResult);
  const closeNotice = useCallback(() => setNotice(null), []);
  const showError = useCallback((text: string) => setNotice({ text, isError: true }), []);
  const { payingId, pay } = usePayment(showError);
  const payments = useMemo(() => ({ canPay: isFresh, payingId, pay }), [isFresh, payingId, pay]);

  useEffect(() => {
    // Otherwise a refresh would show the payment message again
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  }, []);

  const status = !data ? null : hasError ? 'No connection, trying again' : !isFresh ? 'Updating' : null;

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Ribbon view={view} />
      <div className="relative max-w-[1180px] mx-auto px-6 max-[380px]:px-4">
        <Header view={view} status={status}>
          {FEATURES.duckRace && <DuckRaceButton />}
        </Header>
        <main>
          {data
            ? <Pages view={view} data={data} updatedAt={updatedAt} payments={payments} />
            : <LoadingPage hasError={hasError} />}
        </main>
      </div>
      {FEATURES.billScan && <BillScanButton onTransactionsCreated={refresh} />}
      {notice && <Notice message={notice} onClose={closeNotice} />}
    </div>
  );
};

export default App;
