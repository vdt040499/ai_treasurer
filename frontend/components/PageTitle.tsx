import React from 'react';

const PageTitle: React.FC<{ children: string }> = ({ children }) => (
  <h1 className="text-[52px] max-[860px]:text-[clamp(38px,11vw,52px)] font-semibold tracking-[-0.045em] leading-[1.15]">
    {children}
  </h1>
);

export default PageTitle;
