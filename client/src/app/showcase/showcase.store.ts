import { computed, effect, Injectable, signal } from '@angular/core';
import {
    parseShowcaseState,
    type OutfitItem,
    type OutfitSlot,
    type Product,
    type ShowcaseState,
} from '../shared/models/product-state';

const STORAGE_KEY = 'showcase.active';

const EMPTY: ShowcaseState = {
    products: [],
    outfit: [],
    budget: 100,
};

function load(): ShowcaseState {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? parseShowcaseState(JSON.parse(raw)) : EMPTY;
    } catch {
        return EMPTY;
    }
}

@Injectable({ providedIn: 'root' })
export class ShowcaseStore {
    readonly active = signal<ShowcaseState>(load());
    readonly products = computed(() => this.active().products);
    readonly outfit = computed(() => this.active().outfit);
    readonly budget = computed(() => this.active().budget);
    readonly lastToolName = computed(() => this.active().lastToolName ?? '');
    readonly lastQuery = computed(() => this.active().lastQuery ?? '');

    readonly outfitProducts = computed(() => {
        const byId = new Map(this.products().map((p) => [p.id, p]));
        return this.outfit()
            .map((item) => ({ item, product: byId.get(item.productId) }))
            .filter((row): row is { item: OutfitItem; product: Product } => row.product != null);
    });

    readonly outfitTotal = computed(() =>
        this.outfitProducts().reduce((sum, row) => sum + row.product.price, 0)
    );

    readonly remaining = computed(() => this.budget() - this.outfitTotal());

    constructor() {
        effect(() => {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.active()));
        });
    }

    applySnapshot(raw: unknown): void {
        this.active.set(parseShowcaseState(raw));
    }

    setBudget(amount: number): void {
        this.active.update((s) => ({ ...s, budget: amount }));
    }

    clearOutfit(): void {
        this.active.update((s) => ({ ...s, outfit: [] }));
    }

    pinToOutfit(productId: number, slot?: OutfitSlot): void {
        this.active.update((s) => {
            const nextSlot = slot ?? guessClientSlot(s.products.find((p) => p.id === productId));
            const rest = s.outfit.filter((o) => o.productId !== productId && o.slot !== nextSlot);
            return {
                ...s,
                outfit: [...rest, { productId, slot: nextSlot }],
            };
        });
    }

    setProducts(products: Product[], meta?: Partial<ShowcaseState>): void {
        this.active.update((s) => ({
            ...s,
            products,
            ...meta,
        }));
    }
}

function guessClientSlot(product: Product | undefined): OutfitSlot {
    if (!product) return 'acc';
    const n = product.name.toLowerCase();
    if (/sneaker|schoen|shoe/.test(n)) return 'shoes';
    if (/hoodie|sweater|shirt|top|jas/.test(n)) return 'top';
    if (/broek|pants|short/.test(n)) return 'bottom';
    return 'acc';
}
