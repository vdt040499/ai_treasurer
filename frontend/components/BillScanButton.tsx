import React, { lazy, Suspense, useState } from 'react';

// Only downloaded when opened for the first time
const ChatBot = lazy(() => import('./ChatBot'));

/** Hidden for now, see config/features.ts. */
const BillScanButton: React.FC<{ onTransactionsCreated: () => void }> = ({ onTransactionsCreated }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  return (
    <>
      <div
        className={`fixed bottom-24 right-4 md:right-6 w-[400px] h-[600px] max-w-[calc(100vw-32px)] max-h-[calc(100vh-120px)] transition-all duration-300 origin-bottom-right z-50 ${isOpen ? '' : 'scale-0 opacity-0 pointer-events-none'}`}
      >
        {hasOpened && (
          <Suspense fallback={null}>
            <ChatBot onTransactionsCreated={onTransactionsCreated} onClose={() => setIsOpen(false)} />
          </Suspense>
        )}
      </div>
      <button
        type="button" onClick={() => { setHasOpened(true); setIsOpen(open => !open); }}
        className="pill pill-dark fixed bottom-6 right-4 md:right-6 z-50"
      >
        {isOpen ? 'Close' : 'Scan a bill'}
      </button>
    </>
  );
};

export default BillScanButton;
