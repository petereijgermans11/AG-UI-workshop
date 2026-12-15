import type { Product, ShowcaseState } from '../shared/product-state';
import { buildBudgetCardSurface } from './build-budget-card';
import { buildCompareTableSurface } from './build-compare-table';
import { buildOutfitBoardSurface } from './build-outfit-board';
import { buildProductGridSurface } from './build-product-grid';
import type { A2uiOperation } from './catalog-id';
import type { DemoIntent } from '../llm/scripted-picker';

export function resolveOutfitProducts(state: ShowcaseState, extra: Product[] = []): Product[] {
    const byId = new Map<number, Product>();
    for (const p of [...state.products, ...extra]) {
        byId.set(p.id, p);
    }
    return [...byId.values()];
}

export function outfitTotal(state: ShowcaseState, catalog: Product[]): number {
    const byId = new Map(catalog.map((p) => [p.id, p]));
    return state.outfit.reduce((sum, item) => sum + (byId.get(item.productId)?.price ?? 0), 0);
}

export function pickSurface(
    intent: DemoIntent,
    state: ShowcaseState,
    opts: {
        suggestion?: string;
        compareLeft?: Product | null;
        compareRight?: Product | null;
    } = {}
): { messageId: string; operations: A2uiOperation[] } | null {
    const catalog = resolveOutfitProducts(state);

    switch (intent) {
        case 'search':
        case 'list':
        case 'get':
            return buildProductGridSurface(
                state.products,
                intent === 'get' ? 'Productdetail' : 'Gevonden producten'
            );
        case 'outfit':
            return buildOutfitBoardSurface(state.outfit, catalog, opts.suggestion);
        case 'compare':
            return buildCompareTableSurface(opts.compareLeft ?? null, opts.compareRight ?? null);
        case 'budget': {
            const total = outfitTotal(state, catalog);
            return buildBudgetCardSurface({
                budget: state.budget,
                total,
                itemCount: state.outfit.length,
            });
        }
        default:
            return null;
    }
}

export function suggestMissingSlot(state: ShowcaseState, catalog: Product[]): string | undefined {
    const hasShoes = state.outfit.some((o) => o.slot === 'shoes');
    if (hasShoes) return undefined;
    const shoe = catalog.find((p) => /sneaker|schoen|shoe/i.test(p.name) && p.inStock);
    if (!shoe) return 'Tip: voeg nog schoenen toe voor een complete look.';
    return `Tip: combineer met ${shoe.name} (#${shoe.id}) voor een complete look.`;
}
