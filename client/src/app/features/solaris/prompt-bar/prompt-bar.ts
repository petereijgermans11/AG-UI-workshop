import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { SolarisAgent } from '../../../core/agui/solaris-agent';
import { SceneActions } from '../../../core/scene/scene-actions';
import { SceneStore } from '../../../core/scene/scene-store';

@Component({
    selector: 'app-prompt-bar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './prompt-bar.html',
    styleUrl: './prompt-bar.scss',
})
export class PromptBar {
    private readonly agent = inject(SolarisAgent);
    private readonly actions = inject(SceneActions);
    readonly store = inject(SceneStore);
    readonly prompt = signal('');
    readonly listening = signal(false);

    submit(): void {
        const value = this.prompt().trim();
        if (!value) return;
        this.actions.setAttractMode(false);
        void this.agent.runPrompt(value);
        this.prompt.set('');
    }

    startVoice(): void {
        const w = window as unknown as {
            SpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                start(): void;
                onresult:
                    ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
                onend: (() => void) | null;
                onerror: (() => void) | null;
            };
            webkitSpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                start(): void;
                onresult:
                    ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
                onend: (() => void) | null;
                onerror: (() => void) | null;
            };
        };
        const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
        if (!Ctor) {
            this.store.patch(
                { narrator: 'Spraakherkenning wordt niet ondersteund in deze browser.' },
                'voice unsupported'
            );
            return;
        }
        const recognition = new Ctor();
        recognition.lang = 'nl-NL';
        recognition.interimResults = true;
        this.listening.set(true);
        recognition.onresult = (event) => {
            const results = Array.from(event.results);
            const transcript = results.map((r) => r[0].transcript).join(' ');
            this.prompt.set(transcript);
            if (results[results.length - 1]?.isFinal) {
                this.submit();
            }
        };
        recognition.onend = () => this.listening.set(false);
        recognition.onerror = () => this.listening.set(false);
        recognition.start();
    }
}
