import { inject, Injectable } from '@angular/core';
import { AguiEventBus } from '../agui/event-bus';
import { findPlanet } from '../../data/planets';
import { SceneActions } from '../scene/scene-actions';
import type { Mood, PlanetId } from '../scene/scene.model';
import { SceneStore } from '../scene/scene-store';

const MOODS: Array<{ mood: Mood; patterns: RegExp[] }> = [
    { mood: 'dreamy', patterns: [/dromerig|dreamy|dream|droom/i] },
    { mood: 'epic', patterns: [/episch|epic/i] },
    { mood: 'dark', patterns: [/donker|dark/i] },
    { mood: 'mysterious', patterns: [/mysterieus|mysterious|mysterie/i] },
];

@Injectable({ providedIn: 'root' })
export class IntentResolver {
    private readonly store = inject(SceneStore);
    private readonly bus = inject(AguiEventBus);
    private readonly actions = inject(SceneActions);

    resolve(raw: string): void {
        const input = raw.trim();
        if (!input) return;

        const started = performance.now();
        this.bus.emit('RUN_STARTED', `"${input}"`, 'pink');

        const planet = findPlanet(input);
        let handled = false;

        if (/eclips|eclipse/i.test(input)) {
            this.actions.triggerEclipse();
            handled = true;
        }

        if (/explos|explode|vernietig/i.test(input) && planet) {
            this.actions.selectPlanet(planet.id, { explode: true });
            handled = true;
        } else if (planet && /toon|zoom|ga\s+naar|show|go\s+to|select|selecteer/i.test(input)) {
            this.actions.selectPlanet(planet.id);
            handled = true;
        } else if (planet && !handled) {
            this.actions.selectPlanet(planet.id);
            handled = true;
        }

        for (const entry of MOODS) {
            if (entry.patterns.some((p) => p.test(input))) {
                this.actions.setMood(entry.mood);
                handled = true;
            }
        }

        if (/sneller|faster|speed\s*up/i.test(input)) {
            this.actions.setTimeScale(this.store.timeScale() + 0.5);
            handled = true;
        }
        if (/trager|slower|slow\s*down/i.test(input)) {
            this.actions.setTimeScale(this.store.timeScale() - 0.5);
            handled = true;
        }

        if (/muziek\s*uit|mute|stil/i.test(input)) {
            if (!this.store.music().muted) this.actions.toggleMute();
            handled = true;
        }
        if (/muziek\s*aan|unmute|geluid/i.test(input)) {
            if (this.store.music().muted) this.actions.toggleMute();
            handled = true;
        }

        if (/blauw|blue/i.test(input)) {
            this.actions.setPalette(['#3a6ea5', '#a5c8ff', '#0a1224']);
            handled = true;
        }
        if (/goud|gold|paars|purple/i.test(input)) {
            this.actions.setPalette(['#c6a879', '#d0b2ff', '#1a1530']);
            handled = true;
        }

        const compare = this.parseCompare(input);
        if (compare) {
            this.actions.setCompare(compare);
            handled = true;
        }

        if (/ringen\s*(uit|off)/i.test(input)) {
            this.actions.setOrbitFlags({ showRings: false });
            handled = true;
        }
        if (/ringen\s*(aan|on)|rings/i.test(input)) {
            this.actions.setOrbitFlags({ showRings: true });
            handled = true;
        }

        if (!handled) {
            this.store.patch(
                {
                    narrator:
                        'Ik begreep dat niet helemaal. Probeer: “ga naar Jupiter”, “maak het dromerig”, of “laat een eclips zien”.',
                },
                'fallback hint'
            );
        }

        const ms = Math.max(1, Math.round(performance.now() - started));
        this.bus.emit('RULES', `intent resolver · ${ms}ms`, 'green');
        this.bus.emit('TEXT_MESSAGE_END', 'resolver response delivered', 'gold');
        this.bus.emit('RUN_FINISHED', 'safe fallback ready', 'green');
    }

    private parseCompare(input: string): PlanetId[] | null {
        if (!/vergelijk|compare/i.test(input)) return null;
        const found: PlanetId[] = [];
        const lower = input.toLowerCase();
        for (const planet of [
            'mercury',
            'venus',
            'earth',
            'mars',
            'jupiter',
            'saturn',
            'uranus',
            'neptune',
            'mercurius',
            'aarde',
            'saturnus',
            'neptunus',
        ]) {
            if (lower.includes(planet)) {
                const match = findPlanet(planet);
                if (match && !found.includes(match.id)) found.push(match.id);
            }
        }
        return found.length >= 2 ? found.slice(0, 2) : null;
    }
}
