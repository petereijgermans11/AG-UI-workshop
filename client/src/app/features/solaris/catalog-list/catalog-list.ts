import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SOLARIS_CATALOG_ID, SOLARIS_WIDGETS } from '../../../a2ui/solaris-catalog';
import { SolarisAgent } from '../../../core/agui/solaris-agent';

@Component({
    selector: 'app-catalog-list',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './catalog-list.html',
    styleUrl: './catalog-list.scss',
})
export class CatalogList {
    readonly agent = inject(SolarisAgent);
    readonly catalogId = SOLARIS_CATALOG_ID;
    readonly widgets = SOLARIS_WIDGETS;
}
