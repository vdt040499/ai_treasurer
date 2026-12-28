import React, { Suspense, lazy, useMemo, useState } from 'react';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import MemberStatus from './components/MemberStatus';
import BonusIncomeTracker from './components/BonusIncomeTracker';
import FoodExpenseTracker from './components/FoodExpenseTracker';
import FoodSuggestionSlider from './components/FoodSuggestionSlider';
import DebtTracker from './components/DebtTracker';
import { useDashboard } from './hooks/useDashboard';
import { DashboardData, Member, Transaction, TransactionType } from './types';
import { getDebtors } from './utils/debts';
import { resizeImage } from './utils/images';
import { getCurrentMonth } from './utils/time';

// Only downloaded when opened for the first time
const ChatBot = lazy(() => import('./components/ChatBot'));
const DuckRaceModal = lazy(() => import('./components/DuckRaceModal'));

const LOGO_URL = 'https://res.cloudinary.com/dqxrwqict/image/upload/v1767975904/Gemini_Generated_Image_duz4cduz4cduz4cd_ga2zve.png';
const PROFILE_URL = 'https://res.cloudinary.com/dqxrwqict/image/upload/v1767952876/558059282_4215333502071903_3524589644306170946_n_jnxikb.jpg';

const NO_MEMBERS: Member[] = [];

/** Splits the year's transactions into the lists shown on the page. */
const groupTransactions = (data: DashboardData | null) => {
  const transactions = data?.transactions ?? [];
  const income = transactions.filter(t => t.type === TransactionType.INCOME);
  const paidDebts: Transaction[] = (data?.paid_debts ?? []).map(debt => ({
    ...debt,
    id: `debt-${debt.id}`,
    type: TransactionType.DEBT,
    description: debt.description || '',
  }));

  return {
    expenses: transactions.filter(t => t.type === TransactionType.EXPENSE),
    bonuses: income.filter(t => !t.user_id),
    memberHistory: [...income.filter(t => t.user_id), ...paidDebts],
  };
};

const App: React.FC = () => {
  const { data, updatedAt, isLoading, isFresh, hasError, refresh } = useDashboard();
  const [isDuckRaceOpen, setIsDuckRaceOpen] = useState(false);
  const [hasOpenedDuckRace, setHasOpenedDuckRace] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [hasOpenedChat, setHasOpenedChat] = useState(false);

  const members = data?.members ?? NO_MEMBERS;
  const debtors = useMemo(() => getDebtors(members), [members]);
  const { expenses, bonuses, memberHistory } = useMemo(() => groupTransactions(data), [data]);

  const toggleChat = () => {
    setHasOpenedChat(true);
    setIsChatOpen(open => !open);
  };

  const openDuckRace = () => {
    setHasOpenedDuckRace(true);
    setIsDuckRaceOpen(true);
  };

  return (
    <div className="min-h-screen relative flex flex-col p-4 md:p-6 gap-6 max-w-7xl mx-auto">
      {/* Background với gradient và pattern */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-blue-50 via-white to-orange-50"></div>
      <div
        className="fixed inset-0 -z-10 opacity-30"
        style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, rgba(37, 99, 235, 0.15) 1px, transparent 0)`,
          backgroundSize: '40px 40px'
        }}
      ></div>
      {/* Gradient orbs để tạo depth */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div className="fixed top-0 right-1/4 w-96 h-96 bg-orange-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div className="fixed -bottom-8 left-1/2 w-96 h-96 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col gap-6 order-2 lg:order-1 relative z-0">
        <header className="flex justify-between items-center mb-2 px-2">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-orange-500 flex items-center justify-center text-white shadow-xl shadow-blue-200">
                <img src={resizeImage(LOGO_URL, 64)} alt="profile" className="w-full h-16 rounded-2xl object-cover object-center" />
              </div>
              <div>
                <h1 className="text-4xl font-black tracking-tight leading-none bg-gradient-to-r from-blue-600 via-blue-500 to-orange-500 bg-clip-text text-transparent drop-shadow-sm">
                  APPFUND
                </h1>
                <p className="text-slate-500 font-bold text-xs uppercase tracking-tighter mt-1">Application Fund Tracker</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {(hasError || (!isLoading && !isFresh)) && (
              <span className="text-xs font-medium text-slate-500">
                {hasError ? 'Chưa kết nối được máy chủ, đang thử lại...' : 'Đang cập nhật...'}
              </span>
            )}
            {data && <div className="hidden sm:flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-2 rounded-2xl border border-emerald-100 font-bold text-xs">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping"></span>
              {debtors.length === 0 ? <span>Cảm ơn tất cả mọi người đã đóng đầy đủ quỹ THÁNG {getCurrentMonth()} !!!</span> : <span>Đóng quỹ THÁNG {getCurrentMonth()} nè mọi người ơi !!!</span>}
            </div>}
            <img src={resizeImage(PROFILE_URL, 40)} className="w-10 h-10 rounded-full border-2 border-white shadow-md cursor-pointer hover:scale-105 transition-transform" alt="profile" />
          </div>
        </header>

        <Dashboard stats={data?.stats} isLoading={isLoading} />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 flex flex-col gap-6">
            <MemberStatus members={members} updatedAt={updatedAt} isLoading={isLoading} />
            <BonusIncomeTracker
              transactions={bonuses}
              isLoading={isLoading}
            />
            <FoodExpenseTracker
              isLoading={isLoading}
              transactions={expenses}
            />
            <TransactionList
              transactions={memberHistory}
              members={members}
              isLoading={isLoading}
            />
          </div>
          <div className="flex flex-col gap-6">
            <FoodSuggestionSlider transactions={expenses} />
            <DebtTracker debtors={debtors} canPay={isFresh} isLoading={isLoading} />
            <div className="p-6 rounded-3xl bg-gradient-to-br from-yellow-400 to-orange-500 text-white shadow-xl">
              <h3 className="text-xl font-bold mb-2">Hôm nay ăn gì ? 🦆</h3>
              <p className="text-white/80 text-sm leading-relaxed mb-4">
                Khó chọn món? Để mấy con vịt quyết định giúp bạn!
              </p>
              <button
                onClick={openDuckRace}
                className="w-full py-3 bg-white/20 hover:bg-white/30 rounded-xl font-bold transition-all text-sm hover:scale-[1.02] active:scale-[0.98]"
              >
                🏁 Đua Vịt Chọn Món
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* AI Assistant Floating Panel */}
      <div
        className={`fixed bottom-24 right-4 md:right-6 w-[400px] h-[600px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-120px)] transition-all duration-300 transform origin-bottom-right z-50 ${isChatOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'
          }`}
      >
        {hasOpenedChat && (
          <Suspense fallback={null}>
            <ChatBot onTransactionsCreated={refresh} onClose={() => setIsChatOpen(false)} />
          </Suspense>
        )}
      </div>

      {/* AI Assistant Toggle Button */}
      <button
        onClick={toggleChat}
        className={`fixed bottom-6 right-4 md:right-6 w-14 h-14 rounded-full text-white shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-50 ring-4 ring-white/50 animate-bounce-slow ${isChatOpen ? 'bg-orange-500 hover:bg-orange-600' : 'bg-gradient-to-r from-blue-600 to-orange-500'
          }`}
        title="Trợ lý AI"
      >
        {isChatOpen ? (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        )}
      </button>

      {/* Duck Race Modal */}
      {hasOpenedDuckRace && (
        <Suspense fallback={null}>
          <DuckRaceModal isOpen={isDuckRaceOpen} onClose={() => setIsDuckRaceOpen(false)} />
        </Suspense>
      )}
    </div>
  );
};

export default App;
