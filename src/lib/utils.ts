import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const GAME_CONSTANTS = {
  BOARD_SIZE: 800,
  POCKET_RADIUS: 45,
  COIN_RADIUS: 16,
  STRIKER_RADIUS: 22,
  FRICTION: 0.015,
  BOUNCE: 0.7,
  MIN_SPEED: 0.1,
};
