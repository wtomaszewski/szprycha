import { helmetColors } from '../render/spriteFrames.ts';

export const portraits = ['comet', 'echo'] as const;
export type Portrait = (typeof portraits)[number];
export const avatarIds = [...helmetColors, ...portraits] as const;
export type AvatarId = (typeof avatarIds)[number];

export function isPortrait(id: AvatarId): id is Portrait {
  return portraits.some((portrait) => portrait === id);
}

// Older clients validate the entire leaderboard against the three helmet colours.
export const portraitAccept = 'application/json; avatars=portraits';
