import { z } from 'zod';

export const a2uiProductSchema = z.object({
    id: z.number(),
    name: z.string(),
    price: z.number(),
    currency: z.string(),
    description: z.string(),
    imageUrl: z.string(),
    inStock: z.boolean(),
});

export const a2uiOutfitSlotSchema = z.object({
    slot: z.enum(['top', 'bottom', 'shoes', 'acc']),
    label: z.string(),
    product: a2uiProductSchema.nullable(),
});
