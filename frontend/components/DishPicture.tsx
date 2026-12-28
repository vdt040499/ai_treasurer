import React from 'react';
import { getPictureUrl } from '../data/dishes';

interface DishPictureProps {
  picture: string;
  /** Leave empty when the dish name is written next to it. */
  alt?: string;
  isLazy?: boolean;
}

/** Fills its parent, which should be square. */
const DishPicture: React.FC<DishPictureProps> = ({ picture, alt = '', isLazy = false }) => (
  <img
    src={getPictureUrl(picture)} alt={alt} width={200} height={200} draggable={false}
    loading={isLazy ? 'lazy' : undefined} className="block w-full h-full rounded-full"
  />
);

export default DishPicture;
