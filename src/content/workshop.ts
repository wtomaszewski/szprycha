import { z } from 'zod';
import { portraits } from './avatars.ts';

export const paints = ['lime', 'coral'] as const;
export const patterns = ['stripe', 'dots'] as const;
const paidChimes = ['bellGlass', 'bellCopper'] as const;
export const chimes = [...paidChimes, 'bellGold'] as const;
export const decals = ['star', 'bolt', 'heart', 'leaf'] as const;
export const rewards = ['slonce', 'ksiezyc', 'sniezynka', 'sezon'] as const;
export const trails = ['ice', 'ember'] as const;
export const categories = [
  'rama',
  'kask',
  'dzwonek',
  'naklejka',
  'slad',
  'avatar',
] as const;
const price = z.number().int().positive();
export const pricesSchema = z.strictObject({
  start: price,
  classic: price,
  pro: price,
});

const fields = {
  nazwa: z.string().regex(/^workshop\.items\.[a-zA-Z]+$/),
  cena: price,
  ranga: z.string().min(1).optional(),
};
export const workshopSchema = z
  .array(
    z.union([
      z.strictObject({
        ...fields,
        kategoria: z.literal('rama'),
        id: z.enum(paints),
      }),
      z.strictObject({
        ...fields,
        kategoria: z.literal('kask'),
        id: z.enum(patterns),
      }),
      z.strictObject({
        ...fields,
        kategoria: z.literal('dzwonek'),
        id: z.enum(paidChimes),
      }),
      z.strictObject({
        ...fields,
        kategoria: z.literal('dzwonek'),
        id: z.literal('bellGold'),
        cena: z.literal(0),
        ranga: z.literal('legenda'),
      }),
      z.strictObject({
        ...fields,
        kategoria: z.literal('naklejka'),
        id: z.enum(decals),
      }),
      z.strictObject({
        ...fields,
        kategoria: z.literal('slad'),
        id: z.enum(trails),
      }),
      z.strictObject({
        ...fields,
        kategoria: z.literal('avatar'),
        id: z.enum(portraits),
      }),
    ]),
  )
  .superRefine((items, ctx) => {
    if (new Set(items.map((item) => item.id)).size !== items.length)
      ctx.addIssue({ code: 'custom', message: 'Duplicate workshop ID' });
    for (const category of categories)
      if (!items.some((item) => item.kategoria === category))
        ctx.addIssue({
          code: 'custom',
          message: `Missing workshop category: ${category}`,
        });
  });
type Prize = {
  kategoria: 'naklejka';
  id: (typeof rewards)[number];
  nazwa: string;
  cena: 0;
  ranga?: never;
};
export type Item = z.infer<typeof workshopSchema>[number] | Prize;

export function earnedDecals(stickers: string[]): Prize[] {
  return rewards
    .filter((id) => stickers.includes(id))
    .map((id) => ({
      kategoria: 'naklejka',
      id,
      nazwa: 'm5c.stickerNames.' + id,
      cena: 0,
    }));
}

export const inventorySchema = z
  .strictObject({
    owned: z.array(
      z.enum([
        ...paints,
        ...patterns,
        ...chimes,
        ...decals,
        ...rewards,
        ...trails,
        ...portraits,
      ]),
    ),
    equipped: z.strictObject({
      rama: z.enum(paints).optional(),
      kask: z.enum(patterns).optional(),
      dzwonek: z.enum(chimes).optional(),
      naklejka: z.enum([...decals, ...rewards]).optional(),
      slad: z.enum(trails).optional(),
      avatar: z.enum(portraits).optional(),
    }),
  })
  .refine(({ owned, equipped }) =>
    Object.values(equipped).every((id) => !id || owned.includes(id)),
  );
export type Outfit = z.infer<typeof inventorySchema>['equipped'];
export const emptyInventory = (): z.infer<typeof inventorySchema> => ({
  owned: [],
  equipped: {},
});
