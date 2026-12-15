import { z } from 'zod';

/** Product zoals MCP tools / Prisma het naar de client sturen. */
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

/**
 * Shared AG-UI state (STATE_SNAPSHOT).
 * Client en server gebruiken dezelfde shape.
 */
export const showcaseStateSchema = z.object({
    products: z.array(productSchema).default([]),
    outfit: z.array(outfitItemSchema).default([]),
    budget: z.number().default(100),
    lastQuery: z.string().optional(),
    lastToolName: z.string().optional(),
});

export type ShowcaseState = z.infer<typeof showcaseStateSchema>;

export function parseProducts(raw: unknown): Product[] {
    if (raw == null) return [];
    const value = typeof raw === 'string' ? safeJson(raw) : raw;
    if (value == null) return [];
    const list = Array.isArray(value) ? value : [value];
    return list
        .map((item) => productSchema.safeParse(item))
        .filter((r): r is { success: true; data: Product } => r.success)
        .map((r) => r.data);
}

export function parseShowcaseState(raw: unknown): ShowcaseState {
    const parsed = showcaseStateSchema.safeParse(raw ?? {});
    if (parsed.success) return parsed.data;
    return showcaseStateSchema.parse({ products: [] });
}

export function guessSlot(product: Product): OutfitSlot {
    const n = product.name.toLowerCase();
    if (/sneaker|schoen|shoe/.test(n)) return 'shoes';
    if (/hoodie|sweater|shirt|top|jas/.test(n)) return 'top';
    if (/broek|pants|short/.test(n)) return 'bottom';
    return 'acc';
}

function safeJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}
