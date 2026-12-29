import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SolarisShell } from './features/solaris/solaris-shell';

@Component({
    selector: 'app-root',
    imports: [SolarisShell],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<app-solaris-shell />`,
})
export class App {}
