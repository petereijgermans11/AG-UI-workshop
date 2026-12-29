import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { SolarisAgent } from '../../../core/agui/solaris-agent';
import { SceneStore } from '../../../core/scene/scene-store';

@Component({
    selector: 'app-prompt-bar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <form class="prompt-bar" (submit)="$event.preventDefault(); submit()">
            <span class="prompt-icon">✦</span>
            <input
                [value]="prompt()"
                (input)="prompt.set($any($event.target).value)"
                [placeholder]="store.narrator()"
                aria-label="Universe prompt"
            />
            <button type="button" class="mic" (click)="startVoice()" [attr.aria-pressed]="listening()">
                🎤
            </button>
            <button type="submit">SEND <span>↵</span></button>
        </form>
    `,
    styles: `
        .prompt-bar {
            height: 60px;
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 0 4vw;
            border-top: 1px solid rgba(255, 255, 255, 0.11);
            border-bottom: 1px solid rgba(255, 255, 255, 0.11);
            background: #0b0a1d;
            margin: 0;
        }
        .prompt-icon {
            color: #c3a2ff;
        }
        input {
            flex: 1;
            border: 0;
            outline: 0;
            background: transparent;
            color: #e9e3ff;
            font: 13px inherit;
        }
        input::placeholder {
            color: #706c87;
        }
        button {
            color: #b798ed;
            background: none;
            border: 0;
            font-size: 10px;
            letter-spacing: 0.12em;
            cursor: pointer;
        }
        button span {
            border: 1px solid #675987;
            padding: 2px 5px;
            margin-left: 8px;
            border-radius: 3px;
        }
        .mic[aria-pressed='true'] {
            color: #ff94c3;
        }
    `,
})
export class PromptBar {
    private readonly agent = inject(SolarisAgent);
    readonly store = inject(SceneStore);
    readonly prompt = signal('');
    readonly listening = signal(false);

    submit(): void {
        const value = this.prompt().trim();
        if (!value) return;
        this.store.setAttractMode(false);
        void this.agent.runPrompt(value);
        this.prompt.set('');
    }

    startVoice(): void {
        const w = window as unknown as {
            SpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                start(): void;
                onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
                onend: (() => void) | null;
                onerror: (() => void) | null;
            };
            webkitSpeechRecognition?: new () => {
                lang: string;
                interimResults: boolean;
                start(): void;
                onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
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
