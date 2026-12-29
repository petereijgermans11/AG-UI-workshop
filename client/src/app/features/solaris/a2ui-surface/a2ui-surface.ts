import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CopilotA2UISurface } from '@copilotkit/angular/a2ui';
import { solarisCatalog } from '../../../a2ui/solaris-catalog';
import { SolarisAgent } from '../../../core/agui/solaris-agent';
import { SceneStore } from '../../../core/scene/scene-store';

@Component({
    selector: 'app-a2ui-surface',
    imports: [CopilotA2UISurface],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <aside class="surface" aria-label="A2UI surface">
            <div class="surface-head">
                <span><i class="pulse"></i> A2UI SURFACE</span>
                <small>{{ agent.transport() === 'copilotkit' ? 'COPILOTKIT' : 'LOCAL' }}</small>
            </div>
            <div class="surface-body hologram">
                <copilot-a2ui-surface [operations]="agent.operations()" [catalog]="catalog" />
            </div>
            <button class="eclipse-button" type="button" (click)="agent.triggerEclipse()">
                ✦ Trigger eclipse moment <span>↗</span>
            </button>
        </aside>
    `,
    styles: `
        .surface {
            padding: 23px 22px 15px;
            background: linear-gradient(180deg, rgba(24, 22, 48, 0.72), rgba(13, 12, 29, 0.82));
            backdrop-filter: blur(18px) saturate(1.2);
            border-left: 1px solid rgba(255, 255, 255, 0.11);
            overflow: auto;
            height: 100%;
            display: flex;
            flex-direction: column;
        }
        .surface-head {
            display: flex;
            justify-content: space-between;
            padding-bottom: 19px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.11);
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.18em;
            color: #9792bd;
        }
        .pulse {
            display: inline-block;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #70e0c2;
            box-shadow: 0 0 10px #70e0c2;
            margin-right: 7px;
        }
        .surface-head small {
            font-size: 9px;
            color: #625e79;
        }
        .surface-body {
            flex: 1;
        }
        .hologram {
            animation: hologram-in 0.45s ease both;
        }
        .eclipse-button {
            width: 100%;
            margin-top: 20px;
            padding: 12px;
            text-align: left;
            color: #ceb7ff;
            background: #8559c922;
            border: 1px solid #9d75da55;
            border-radius: 5px;
            font-size: 11px;
            cursor: pointer;
        }
        .eclipse-button span {
            float: right;
        }
        @keyframes hologram-in {
            from {
                opacity: 0;
                transform: translateY(8px) scale(0.98);
                filter: blur(4px);
            }
            to {
                opacity: 1;
                transform: none;
                filter: none;
            }
        }
        @media (max-width: 900px) {
            .surface {
                border-left: 0;
                border-top: 1px solid rgba(255, 255, 255, 0.11);
            }
        }
    `,
})
export class A2uiSurface {
    readonly store = inject(SceneStore);
    readonly agent = inject(SolarisAgent);
    readonly catalog = solarisCatalog;
}
