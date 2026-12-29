import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CopilotA2UISurface } from '@copilotkit/angular/a2ui';
import { solarisCatalog } from '../../../a2ui/solaris-catalog';
import { SolarisAgent } from '../../../core/agui/solaris-agent';
import { SceneStore } from '../../../core/scene/scene-store';
import { CatalogList } from '../catalog-list/catalog-list';

@Component({
    selector: 'app-a2ui-surface',
    imports: [CopilotA2UISurface, CatalogList],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './a2ui-surface.html',
    styleUrl: './a2ui-surface.scss',
})
export class A2uiSurface {
    readonly store = inject(SceneStore);
    readonly agent = inject(SolarisAgent);
    readonly catalog = solarisCatalog;

    onWidgetAction(event: Event): void {
        const control = (event.target as HTMLElement).closest('button, input');
        if (!control) return;
        const label =
            control instanceof HTMLInputElement
                ? `tempo ${control.value}×`
                : (control.getAttribute('aria-label') ?? control.textContent?.trim() ?? 'knop');
        this.agent.noteUiAction(label);
    }
}
