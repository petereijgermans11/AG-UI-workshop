import { createAngularCatalog, type A2UICatalogDefinitions } from '@copilotkit/angular/a2ui';
import { BudgetCardComponent, budgetCardDefinition } from './budget-card.component';
import { CompareTableComponent, compareTableDefinition } from './compare-table.component';
import { OutfitBoardComponent, outfitBoardDefinition } from './outfit-board.component';
import { ProductGridComponent, productGridDefinition } from './product-grid.component';

export const OUTFIT_CATALOG_ID = 'outfit-lab://catalog';

const definitions = {
    ProductGrid: productGridDefinition,
    OutfitBoard: outfitBoardDefinition,
    CompareTable: compareTableDefinition,
    BudgetCard: budgetCardDefinition,
} satisfies A2UICatalogDefinitions;

export const outfitCatalog = createAngularCatalog(
    definitions,
    {
        ProductGrid: ProductGridComponent,
        OutfitBoard: OutfitBoardComponent,
        CompareTable: CompareTableComponent,
        BudgetCard: BudgetCardComponent,
    },
    { catalogId: OUTFIT_CATALOG_ID, includeBasicCatalog: true },
);
