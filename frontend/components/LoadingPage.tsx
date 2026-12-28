import React from 'react';

const Bar: React.FC<{ className: string }> = ({ className }) => (
  <div className={`rounded-xl bg-[#E3E6F2] animate-pulse ${className}`} />
);

/** Shown on the very first visit. Later visits start with the saved copy. */
const LoadingPage: React.FC<{ hasError: boolean }> = ({ hasError }) => (
  <div className="flex flex-wrap items-start gap-x-12 gap-y-9 pt-[58px] pb-16">
    <div className="flex-[999_1_540px] min-w-0">
      <p role="status" className="text-[17px] font-semibold text-sub">
        {hasError
          ? 'The server is not answering yet. Trying again.'
          : 'Loading the fund. The first visit of the day can take a minute.'}
      </p>
      <div aria-hidden="true">
        <Bar className="w-[min(420px,80%)] h-[88px] mt-4" />
        <Bar className="w-[min(300px,60%)] h-6 mt-5" />
        <Bar className="h-[190px] mt-14" />
      </div>
    </div>
    <div aria-hidden="true" className="card flex-[1_1_440px] min-w-0 p-[26px]">
      <Bar className="w-32 h-5" />
      <Bar className="w-52 h-11 mt-4" />
      {[0, 1, 2].map(row => <Bar key={row} className="h-12 mt-5" />)}
    </div>
  </div>
);

export default LoadingPage;
