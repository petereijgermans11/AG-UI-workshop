import { createAngularCatalog, type A2UICatalogDefinitions } from '@copilotkit/angular/a2ui';
import { ColorPaletteComponent, colorPaletteDefinition } from './color-palette.component';
import { MissionCardComponent, missionCardDefinition } from './mission-card.component';
import { MusicDeckComponent, musicDeckDefinition } from './music-deck.component';
import { OrbitControlsComponent, orbitControlsDefinition } from './orbit-controls.component';
import { PlanetCardComponent, planetCardDefinition } from './planet-card.component';
import { PlanetCompareComponent, planetCompareDefinition } from './planet-compare.component';

export const SOLARIS_CATALOG_ID = 'solaris://catalog';

const definitions = {
    PlanetCard: planetCardDefinition,
    MusicDeck: musicDeckDefinition,
    OrbitControls: orbitControlsDefinition,
    ColorPalette: colorPaletteDefinition,
    PlanetCompare: planetCompareDefinition,
    MissionCard: missionCardDefinition,
} satisfies A2UICatalogDefinitions;

export const SOLARIS_WIDGETS = Object.keys(definitions);

export const solarisCatalog = createAngularCatalog(
    definitions,
    {
        PlanetCard: PlanetCardComponent,
        MusicDeck: MusicDeckComponent,
        OrbitControls: OrbitControlsComponent,
        ColorPalette: ColorPaletteComponent,
        PlanetCompare: PlanetCompareComponent,
        MissionCard: MissionCardComponent,
    },
    { catalogId: SOLARIS_CATALOG_ID, includeBasicCatalog: true }
);
