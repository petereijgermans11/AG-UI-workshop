export type McpToolName = 'list_products' | 'search_products' | 'get_product';

export type DemoIntent = 'search' | 'list' | 'get' | 'outfit' | 'compare' | 'budget';

export interface ScriptedToolPick {
    intent: DemoIntent;
    tool: McpToolName | null;
    args: Record<string, unknown>;
    productId?: number;
    maxPrice?: number;
}

/**
 * Fallback zonder LLM: kiest intent + optionele MCP-tool via regels.
 * Demo-script: search+price, outfit, compare, budget.
 */
export function pickToolForQuery(query: string): ScriptedToolPick {
    const q = query.toLowerCase().trim();
    const productId = extractProductId(q);
    const maxPrice = extractMaxPrice(q);

    if (/budget|binnen budget/.test(q)) {
        return { intent: 'budget', tool: null, args: {} };
    }

    if (/vergelijk/.test(q)) {
        return {
            intent: 'compare',
            tool: productId != null ? 'get_product' : null,
            args: productId != null ? { query: String(productId) } : {},
            productId,
        };
    }

    if (/bouw\s+outfit|outfit\s+met|\bpin\b/.test(q)) {
        return {
            intent: 'outfit',
            tool: productId != null ? 'get_product' : null,
            args: productId != null ? { query: String(productId) } : {},
            productId,
        };
    }

    if (productId != null && /^(?:product|id)?\s*#?\d+$/.test(q.replace(/\s+/g, ' ').trim())) {
        return {
            intent: 'get',
            tool: 'get_product',
            args: { query: String(productId) },
            productId,
        };
    }

    const idMatch = q.match(/\b(?:product|id)\s*#?(\d+)\b/) ?? q.match(/^#?(\d+)$/);
    if (idMatch && !/hoodie|zoek|toon|warm|onder/.test(q)) {
        return {
            intent: 'get',
            tool: 'get_product',
            args: { query: idMatch[1] },
            productId: Number(idMatch[1]),
        };
    }

    const filler =
        /^(all|alles|alle|list|show|toon|tonen|everything|collectie|producten|product|de|het|een|the|warme|warm|onder)$/;
    const tokens = q
        .replace(/onder\s*\d+/g, ' ')
        .split(/\W+/)
        .filter(Boolean);
    const meaningful = tokens.filter((t) => !filler.test(t) && !/^\d+$/.test(t));

    if (!q || meaningful.length === 0) {
        return { intent: 'list', tool: 'list_products', args: {}, maxPrice };
    }

    return {
        intent: 'search',
        tool: 'search_products',
        args: { query: meaningful.join(' ') },
        maxPrice,
    };
}

export function extractMaxPrice(query: string): number | undefined {
    const m = query.toLowerCase().match(/onder\s*€?\s*(\d+)/);
    return m ? Number(m[1]) : undefined;
}

export function extractProductId(query: string): number | undefined {
    const m =
        query.toLowerCase().match(/\b(?:product|id)\s*#?(\d+)\b/) ??
        query.toLowerCase().match(/#(\d+)\b/);
    return m ? Number(m[1]) : undefined;
}
