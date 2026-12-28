import React, { lazy, Suspense, useState } from 'react';

// Only downloaded when opened for the first time
const DuckRaceModal = lazy(() => import('./DuckRaceModal'));

/** Hidden for now, see config/features.ts. */
const DuckRaceButton = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  return (
    <>
      <button
        type="button" onClick={() => { setHasOpened(true); setIsOpen(true); }}
        className="pill pill-light bg-white shadow-[0_0_0_1px_#D6DAEA]"
      >
        Duck race
      </button>
      {hasOpened && (
        <Suspense fallback={null}>
          <DuckRaceModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
        </Suspense>
      )}
    </>
  );
};

export default DuckRaceButton;
