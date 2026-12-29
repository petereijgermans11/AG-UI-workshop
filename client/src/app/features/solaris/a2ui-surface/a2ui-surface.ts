import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CopilotA2UISurface } from '@copilotkit/angular/a2ui';
import { solarisCatalog } from '../../../a2ui/solaris-catalog';
import { SolarisAgent } from '../../../core/agui/solaris-agent';
import { SceneStore } from '../../../core/scene/scene-store';

@Component({
    selector: 'app-a2ui-surface',
    imports: [CopilotA2UISurface],
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './a2ui-surface.html',
    styleUrl: './a2ui-surface.scss',
})
export class A2uiSurface {
    readonly store = inject(SceneStore);
    readonly agent = inject(SolarisAgent);
    readonly catalog = solarisCatalog;
}
