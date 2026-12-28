import React, { memo } from 'react';
import { formatSignedCurrency } from '../utils/currency';
import { formatDay } from '../utils/time';
import { TransactionItem } from '../utils/transactions';
import Avatar from './Avatar';
import DishPicture from './DishPicture';
import { GiftIcon } from './icons';

const TransactionRow: React.FC<{ item: TransactionItem; photo?: string | null }> = ({ item, photo }) => (
  <li className="row flex items-center gap-3.5 py-[11px] border-t border-line">
    <div aria-hidden="true" className="flex-none w-11 h-11">
      {item.kind === 'fund' && <Avatar id={item.userId} name={item.title} photo={photo} size={44} />}
      {item.picture && <DishPicture picture={item.picture} isLazy />}
      {item.kind === 'sponsor' && (
        <span className="grid place-items-center w-11 h-11 rounded-full bg-[#EEF0FF] text-brand"><GiftIcon /></span>
      )}
    </div>
    <div className="flex-1 min-w-0 leading-[1.4]">
      <div lang="vi" className="font-semibold">{item.title}</div>
      <div className="text-sm text-sub line-clamp-2" title={item.detail}>{item.detail}</div>
    </div>
    <span className="text-sm text-sub whitespace-nowrap tabular-nums">{formatDay(item.date)}</span>
    <span className={`w-28 max-[860px]:w-[98px] text-right font-semibold tabular-nums ${item.amount > 0 ? 'text-income' : ''}`}>
      {formatSignedCurrency(item.amount)}
    </span>
  </li>
);

export default memo(TransactionRow);
