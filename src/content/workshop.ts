import { z } from 'zod';

export const paints = ['lime', 'coral'] as const;
export const patterns = ['stripe', 'dots'] as const;
export const chimes = ['bellGlass', 'bellCopper'] as const;
export const categories = ['rama', 'kask', 'dzwonek'] as const;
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
    z.discriminatedUnion('kategoria', [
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
        id: z.enum(chimes),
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
export type Item = z.infer<typeof workshopSchema>[number];

export const inventorySchema = z
  .strictObject({
    owned: z.array(z.enum([...paints, ...patterns, ...chimes])),
    equipped: z.strictObject({
      rama: z.enum(paints).optional(),
      kask: z.enum(patterns).optional(),
      dzwonek: z.enum(chimes).optional(),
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
