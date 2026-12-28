import React, { useEffect } from 'react';
import { CloseIcon } from './icons';

const HIDE_MS = 9_000;

export interface NoticeMessage {
  text: string;
  isError?: boolean;
}

/** A short message at the bottom of the screen. */
const Notice: React.FC<{ message: NoticeMessage; onClose: () => void }> = ({ message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, HIDE_MS);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div className="fixed inset-x-4 bottom-6 z-50 flex justify-center pointer-events-none">
      <div
        role={message.isError ? 'alert' : 'status'}
        className="rise pointer-events-auto flex items-center gap-2 max-w-[560px] pl-5 pr-1.5 py-1.5 rounded-[22px] bg-ink text-white text-[15px] shadow-[0_20px_40px_-14px_rgba(11,20,55,.6)]"
      >
        <span>{message.text}</span>
        <button type="button" onClick={onClose} aria-label="Close" className="flex-none grid place-items-center w-11 h-11 rounded-full hover:bg-white/10">
          <CloseIcon />
        </button>
      </div>
    </div>
  );
};

export default Notice;
