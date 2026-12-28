import React, { useState } from 'react';
import { resizeImage } from '../utils/images';

// Background and text colour, shown when a member has no photo
const COLORS = [
  ['#E2E7FF', '#2B3BB5'], ['#DDF5EA', '#14603F'], ['#FFE1EE', '#9A1F5C'], ['#FFEBC8', '#7A4A00'],
  ['#ECE0FF', '#5A2DA8'], ['#DFF0FF', '#0F5487'], ['#FFE2D4', '#93380B'], ['#E8E9F3', '#3A4263'],
];

const getInitials = (name: string) =>
  name.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase();

interface AvatarProps {
  id: string | null;
  name: string;
  photo?: string | null;
  size: number;
}

/** Decorative: the name is always written next to it. */
const Avatar: React.FC<AvatarProps> = ({ id, name, photo, size }) => {
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);

  if (photo && photo !== brokenPhoto) {
    return (
      <img
        src={resizeImage(photo, size)} alt="" width={size} height={size} loading="lazy"
        onError={() => setBrokenPhoto(photo)}
        className="flex-none rounded-full object-cover bg-mist" style={{ width: size, height: size }}
      />
    );
  }
  const [background, color] = COLORS[Number(id ?? 0) % COLORS.length];
  return (
    <span
      aria-hidden="true" className="flex-none grid place-items-center rounded-full text-[13px] font-semibold"
      style={{ width: size, height: size, background, color }}
    >
      {getInitials(name)}
    </span>
  );
};

export default Avatar;
