import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { z } from 'zod';
import type { Mood } from '../core/scene/scene.model';
import { SceneStore } from '../core/scene/scene-store';

export const musicDeckDefinition = {
    props: z.object({
        planetId: z.string().optional(),
    }),
};

const MOODS: Mood[] = ['mysterious', 'epic', 'dreamy', 'dark'];

@Component({
    selector: 'app-a2ui-music-deck',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section class="deck">
            <div class="section-title">
                <span>MUSIC DECK</span>
                <span class="bars"><i></i><i></i><i></i><i></i><i></i></span>
            </div>
            <div class="mood-row">
                @for (item of moods; track item) {
                    <button [class.active]="store.mood() === item" (click)="store.setMood(item)">
                        {{ item }}
                    </button>
                }
            </div>
            <div class="slider-line">
                <span>tempo</span>
                <input
                    type="range"
                    min="0.5"
                    max="4"
                    step="0.5"
                    [value]="store.timeScale()"
                    (input)="onTempo($event)"
                />
                <b>{{ store.timeScale() }}×</b>
            </div>
            <div class="slider-line">
                <span>intensity</span>
                <div class="meter">
                    <i [style.width.%]="store.music().intensity * 100"></i>
                </div>
                <b>{{ (store.music().intensity * 10) | number: '1.0-0' }}/10</b>
            </div>
            <div class="slider-line">
                <span>bass</span>
                <div class="meter">
                    <i [style.width.%]="store.music().bassWeight * 100"></i>
                </div>
                <b>{{ (store.music().bassWeight * 10) | number: '1.0-0' }}/10</b>
            </div>
        </section>
    `,
    styles: `
        .deck {
            border-bottom: 1px solid rgba(255, 255, 255, 0.11);
            padding: 22px 0;
        }
        .section-title {
            display: flex;
            justify-content: space-between;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.18em;
            color: #9792bd;
        }
        .bars {
            display: flex;
            align-items: end;
            gap: 3px;
            height: 13px;
        }
        .bars i {
            display: block;
            width: 3px;
            background: #c09bff;
            height: 60%;
            animation: bars 0.7s infinite alternate;
        }
        .bars i:nth-child(2) {
            height: 100%;
            animation-delay: 0.2s;
        }
        .bars i:nth-child(3) {
            height: 45%;
            animation-delay: 0.35s;
        }
        .bars i:nth-child(4) {
            height: 78%;
            animation-delay: 0.1s;
        }
        .bars i:nth-child(5) {
            height: 55%;
            animation-delay: 0.28s;
        }
        .mood-row {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 5px;
            margin: 15px 0;
        }
        .mood-row button {
            padding: 7px 2px;
            color: #85809e;
            background: #ffffff06;
            border: 1px solid transparent;
            border-radius: 4px;
            font-size: 9px;
            cursor: pointer;
        }
        .mood-row button.active {
            color: #d2baff;
            border-color: #9870dc99;
            background: #7a4fbd22;
        }
        .slider-line {
            display: grid;
            grid-template-columns: 56px 1fr 26px;
            gap: 8px;
            align-items: center;
            color: #817c99;
            font-size: 10px;
            margin-top: 12px;
        }
        .slider-line input {
            accent-color: #b793fc;
            width: 100%;
        }
        .slider-line b {
            color: #d8c5ff;
            font-size: 10px;
            text-align: right;
        }
        .meter {
            height: 4px;
            background: #ffffff0d;
            border-radius: 4px;
            overflow: hidden;
        }
        .meter i {
            display: block;
            height: 100%;
            background: linear-gradient(90deg, #8060d2, #d3b1ff);
            border-radius: 4px;
            transition: 0.4s;
        }
        @keyframes bars {
            to {
                transform: scaleY(0.35);
            }
        }
    `,
    imports: [DecimalPipe],
})
export class MusicDeckComponent {
    readonly store = inject(SceneStore);
    readonly props = input<Record<string, unknown>>({});
    readonly moods = MOODS;

    onTempo(event: Event): void {
        const value = Number((event.target as HTMLInputElement).value);
        this.store.setTimeScale(value);
    }
}
