import { Transaction, TransactionType } from '../types';
import { normalizeText } from '../utils/text';
import { formatDay } from '../utils/time';

/**
 * Dishes with a drawing in `public/dishes/<id>.svg`.
 * `names` are the spellings used in the expense list (see `normalizeText`): they are counted as one dish.
 */
const CATALOGUE = [
  { id: 'pao', name: 'Pao', names: ['pao', 'tompao', 'tom pao'] },
  { id: 'tacos', name: 'Tacos', names: ['tacos', 'taco'] },
  { id: 'traicay', name: 'Trái Cây', names: ['trai cay'] },
  { id: 'nemchua', name: 'Nem Chua Rán', names: ['nem chua ran', 'nem chua ran nho'] },
  { id: 'banhtrang', name: 'Bánh Tráng', names: ['banh trang', 'banh trang minh nguyet'] },
  { id: 'neca', name: 'Neca', names: ['neca'] },
  { id: 'traicayto', name: 'Trái Cây Tô', names: ['trai cay to'] },
  { id: 'che', name: 'Chè Thập Cẩm', names: ['che', 'che thap cam'] },
  { id: 'banhduc', name: 'Bánh Đúc', names: ['banh duc', 'banh duc dac biet'] },
  { id: 'supcua', name: 'Súp Cua', names: ['sup cua'] },
  { id: 'baochien', name: 'Bánh Bao Chiên Nước', names: ['banh bao chien nuoc'] },
  { id: 'takoyaki', name: 'Takoyaki', names: ['takoyaki'] },
  { id: 'ganuong', name: 'Thế Giới Gà Nướng', names: ['the gioi ga nuong'] },
  { id: 'banhxep', name: 'Bánh Xếp', names: ['banh xep', 'banh xep thao tran boi co', 'banh quai vac'] },
  { id: 'goicuon', name: 'Gỏi Cuốn Tôm Thịt', names: ['goi cuon tom thit', 'goi cuon'] },
  { id: 'chebuoi', name: 'Chè Bưởi Vĩnh Long', names: ['che buoi vinh long', 'che buoi'] },
  { id: 'hacao', name: 'Há Cảo', names: ['ha cao'] },
  { id: 'gavien', name: 'Gà Viên', names: ['ga vien'] },
  { id: 'banhcuon', name: 'Bánh Cuốn Tây Sơn', names: ['banh cuon tay son', 'banh cuon'] },
  { id: 'banhmi', name: 'Bánh Mì Nướng Muối Ớt', names: ['banh mi nuong muoi ot'] },
  { id: 'banhgio', name: 'Bánh Giò', names: ['banh gio'] },
  { id: 'pizza', name: 'Pizza', names: ['pizza'] },
  { id: 'banhxoai', name: 'Bánh Tráng Trái Xoài', names: ['banh trang trai xoai'] },
  { id: 'banhsuque', name: 'Bánh Su Que', names: ['banh su que'] },
  { id: 'khucbach', name: 'COCO SUMMER Desserts', names: ['coco summer desserts'] },
  { id: 'kembo', name: 'Kem Bơ', names: ['kem bo'] },
  { id: 'xoichien', name: 'Xôi Chiên', names: ['xoi chien'] },
  { id: 'flansup', name: 'Súp Cua & Bánh Flan', names: ['sup cua banh flan', 'sup pich'] },
  { id: 'banhhoa', name: 'Bánh Trung Hoa', names: ['banh trung hoa'] },
];

/** Covered plate, for dishes nobody has drawn yet. */
const NO_PICTURE = 'plate';

/** The table on the Dishes page has eight plates around the chosen one. */
const MIN_CHOICES = 9;

export interface Dish {
  id: string;
  name: string;
  picture: string;
  /** Times ordered this year. */
  count: number;
  lastDate: string | null;
  shop: string;
  /** Page of the last order. */
  url: string | null;
}

export interface Suggestion {
  dish: Dish;
  reason: string;
}

const byName = new Map(CATALOGUE.flatMap(dish => dish.names.map(name => [name, dish] as const)));
const longestNamesFirst = [...byName.keys()].sort((a, b) => b.length - a.length);

/** Drawing for a dish name. "Pizza Hải Sản" is not in the catalogue but gets the pizza. */
export const getPicture = (dishName: string) => {
  const name = normalizeText(dishName);
  const match = longestNamesFirst.find(known => name === known || name.startsWith(`${known} `));
  return match ? byName.get(match)!.id : NO_PICTURE;
};

export const getPictureUrl = (picture: string) => `/dishes/${picture}.svg`;

/** Expenses are written as "Dish" with a separate shop, or as "Dish - Shop". */
export const splitDishName = ({ food_name, restaurant_name, description }: Transaction) => {
  const [name, ...rest] = (food_name?.trim() || description || '').split(' - ');
  return { name: name.trim() || 'Spending', shop: restaurant_name?.trim() || rest.join(' - ').trim() };
};

/** Every dish ordered in the given transactions, most ordered first. */
export const getDishes = (transactions: Transaction[]): Dish[] => {
  const dishes = new Map<string, Dish>();
  const newestFirst = transactions
    .filter(transaction => transaction.type === TransactionType.EXPENSE)
    .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

  for (const transaction of newestFirst) {
    const { name, shop } = splitDishName(transaction);
    const known = byName.get(normalizeText(name));
    const picture = known?.id ?? getPicture(name);
    // Without a dish name or a matching drawing it is something else, such as a party
    if (!transaction.food_name && picture === NO_PICTURE) continue;

    const id = known?.id ?? normalizeText(name);
    const url = transaction.source_url?.startsWith('https://') ? transaction.source_url : null;
    const dish = dishes.get(id);
    if (dish) {
      dish.count++;
      dish.shop ||= shop;
      dish.url ??= url;
    } else {
      dishes.set(id, {
        id, name: known?.name ?? name, picture, count: 1, lastDate: transaction.transaction_date, shop, url,
      });
    }
  }
  return [...dishes.values()].sort((a, b) => b.count - a.count);
};

/** Adds known dishes when only a few were ordered, as in the first weeks of a year. */
export const fillChoices = (dishes: Dish[]): Dish[] => {
  const missing = CATALOGUE
    .filter(({ id }) => !dishes.some(dish => dish.id === id))
    .slice(0, Math.max(0, MIN_CHOICES - dishes.length))
    .map(({ id, name }): Dish => ({ id, name, picture: id, count: 0, lastDate: null, shop: '', url: null }));
  return [...dishes, ...missing];
};

/** Not ordered for the longest time first; never ordered counts as longest. */
export const compareLastDate = (a: Dish, b: Dish) => (a.lastDate ?? '').localeCompare(b.lastDate ?? '');

/** The three most ordered dishes, alternating with the three not ordered for the longest time. */
export const getSuggestions = (choices: Dish[]): Suggestion[] => {
  const favourites = choices.slice(0, 3);
  const forgotten = choices.slice(3).sort(compareLastDate).slice(0, 3);
  return favourites.flatMap((dish, i) => [
    { dish, reason: dish.count > 1 ? 'Team favourite' : 'Worth a try' },
    { dish: forgotten[i], reason: forgotten[i].count > 0 ? 'Not for a while' : 'Not yet this year' },
  ]);
};

/** "Ordered 5 times, last on 8 Dec" */
export const describeOrders = ({ count, lastDate }: Dish) => {
  if (!lastDate) return 'Not ordered yet this year';
  const times = count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`;
  return `Ordered ${times}, last on ${formatDay(lastDate)}`;
};

/** The last shop page we ordered from, or a search for the dish. */
export const getOrderUrl = ({ url, name, shop }: Dish) =>
  url ?? `https://shopeefood.vn/ho-chi-minh/dia-diem?q=${encodeURIComponent(`${name} ${shop}`.trim())}`;
