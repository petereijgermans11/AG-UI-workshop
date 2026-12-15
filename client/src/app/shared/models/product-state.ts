import { z } from 'zod';

/** Spiegel van server/src/shared/product-state.ts — AG-UI STATE_SNAPSHOT. */
export const productSchema = z.object({
    id: z.number(),
    name: z.string(),
    price: z.number(),
    currency: z.string(),
    description: z.string(),
    imageUrl: z.string(),
    inStock: z.boolean(),
});

export type Product = z.infer<typeof productSchema>;

export const outfitSlotSchema = z.enum(['top', 'bottom', 'shoes', 'acc']);
export type OutfitSlot = z.infer<typeof outfitSlotSchema>;

export const outfitItemSchema = z.object({
    productId: z.number(),
    slot: outfitSlotSchema.optional(),
});

export type OutfitItem = z.infer<typeof outfitItemSchema>;

export const showcaseStateSchema = z.object({
    products: z.array(productSchema).default([]),
    outfit: z.array(outfitItemSchema).default([]),
    budget: z.number().default(100),
    lastQuery: z.string().optional(),
    lastToolName: z.string().optional(),
});

export type ShowcaseState = z.infer<typeof showcaseStateSchema>;

export function parseShowcaseState(raw: unknown): ShowcaseState {
    const parsed = showcaseStateSchema.safeParse(raw ?? {});
    if (parsed.success) return parsed.data;
    return showcaseStateSchema.parse({ products: [] });
}
