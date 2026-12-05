import { prisma } from '../db';
import type { Product } from '../types/product';

/** Velden die we naar de client sturen. */
const productSelect = {
    id: true,
    name: true,
    price: true,
    currency: true,
    description: true,
    imageUrl: true,
    inStock: true,
} as const;

/** Geeft alle producten, in de volgorde van de seed. */
export async function listProducts(): Promise<Product[]> {
    return prisma.product.findMany({
        select: productSelect,
        orderBy: { id: 'asc' },
    });
}

/** Woorden die de intent “toon alles” markeren, geen zoekterm. */
const LIST_ALL_WORDS = new Set(['alle', 'alles', 'all', 'producten', 'product', 'collectie', 'lijst', 'toon', 'tonen', 'show', 'list', 'the', 'de', 'het', 'een']);

/**
 * Geeft producten die passen bij de zoekopdracht.
 * - leeg / alleen “alles/producten/…” → alle producten
 * - “alle hoodies” → zoekt op hoodies (niet alles)
 */
export async function searchProducts(query: string): Promise<Product[]> {
    const q = query.toLowerCase().trim();
    const products = await listProducts();
    const rawTokens = q.split(/\W+/).filter((t) => t.length >= 2);
    const searchTokens = rawTokens
        .filter((t) => !LIST_ALL_WORDS.has(t));
    if (!q || searchTokens.length === 0) {
        return products;
    }

    const matches = products.filter((p) => {
        const name = p.name.toLowerCase();
        const haystack = `${name} ${p.description.toLowerCase()}`;
        const nameWords = name.split(/\W+/).filter(Boolean);
        return (
            String(p.id) === q ||
            nameWords.some((w) => w.length >= 3 && (q.includes(w) || searchTokens.some((t) => w.includes(t) || t.includes(w)))) ||
            searchTokens.some((t) => haystack.includes(t))
        );
    });

    console.log(`Zoekopdracht "${query}" -> ${matches.length} resultaat(en)`);
    return matches;
}

export async function findProduct(query: string): Promise<Product | null> {
    const q = query.toLowerCase();
    const products = await listProducts();
    const result =
        products.find((p) => String(p.id) === q) ??
        products.find((p) => q.includes(p.name.toLowerCase())) ??
        products.find((p) =>
            p.name
                .toLowerCase()
                .split(' ')
                .some((w) => q.includes(w))
        ) ??
        null;
    if (result) {
        console.log(`Product gevonden voor "${query}": ${result.name}`);
    }
    return result;
}
