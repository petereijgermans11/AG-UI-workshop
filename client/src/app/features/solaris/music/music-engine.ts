import { effect, inject, Injectable, OnDestroy } from '@angular/core';
import { SceneStore } from '../../../core/scene/scene-store';
import { PLANET_BY_ID } from '../../../data/planets';
import type { PlanetId } from '../../../core/scene/scene.model';

@Injectable({ providedIn: 'root' })
export class MusicEngine implements OnDestroy {
    private readonly store = inject(SceneStore);
    private ctx?: AudioContext;
    private master?: GainNode;
    private analyser?: AnalyserNode;
    private dry?: GainNode;
    private wet?: GainNode;
    private panner?: PannerNode;
    private delayL?: DelayNode;
    private delayR?: DelayNode;
    private convolver?: ConvolverNode;
    private compressor?: DynamicsCompressorNode;
    private warmth?: BiquadFilterNode;
    private chorus?: DelayNode;
    private nodes: AudioNode[] = [];
    private timers: number[] = [];
    private raf = 0;
    private graphKey = '';

    constructor() {
        effect(() => {
            const unlocked = this.store.audioUnlocked();
            const music = this.store.music();
            const planetId = this.store.state().selectedPlanet;
            if (!unlocked) return;

            void this.ensureContext().then(() => {
                if (music.muted) {
                    this.setMasterGain(0);
                    return;
                }
                this.setMasterGain(0.24 * music.intensity);
                this.updateSpace(planetId, music.reverb);
                const key = `${planetId}|${music.tempo}|${music.brightness}|${music.bassWeight}|${music.reverb}|${music.mood}`;
                if (key !== this.graphKey) {
                    this.graphKey = key;
                    this.rebuildGraph(planetId);
                }
            });
        });
    }

    ngOnDestroy(): void {
        this.teardownGraphOnly();
        cancelAnimationFrame(this.raf);
        void this.ctx?.close();
    }

    async unlock(): Promise<void> {
        await this.ensureContext();
        this.store.unlockAudio();
    }

    private async ensureContext(): Promise<void> {
        if (!this.ctx) {
            this.ctx = new AudioContext();
            this.master = this.ctx.createGain();
            this.master.gain.value = 0;

            this.warmth = this.ctx.createBiquadFilter();
            this.warmth.type = 'lowshelf';
            this.warmth.frequency.value = 240;
            this.warmth.gain.value = 5.8;

            const air = this.ctx.createBiquadFilter();
            air.type = 'highshelf';
            air.frequency.value = 3800;
            air.gain.value = -1.6;

            const saturator = this.ctx.createWaveShaper();
            saturator.curve = this.makeWarmCurve();
            saturator.oversample = '2x';

            this.panner = this.ctx.createPanner();
            this.panner.panningModel = 'HRTF';
            this.panner.distanceModel = 'inverse';
            this.panner.refDistance = 10;
            this.panner.maxDistance = 80;
            this.panner.rolloffFactor = 0.55;
            this.panner.coneInnerAngle = 360;

            const listener = this.ctx.listener;
            if (listener.positionX) {
                listener.positionX.value = 0;
                listener.positionY.value = 6;
                listener.positionZ.value = 16;
                listener.forwardX.value = 0;
                listener.forwardY.value = 0;
                listener.forwardZ.value = -1;
                listener.upX.value = 0;
                listener.upY.value = 1;
                listener.upZ.value = 0;
            }

            this.dry = this.ctx.createGain();
            this.wet = this.ctx.createGain();
            this.dry.gain.value = 0.72;
            this.wet.gain.value = 0.5;

            this.chorus = this.ctx.createDelay(0.05);
            this.chorus.delayTime.value = 0.018;
            const chorusGain = this.ctx.createGain();
            chorusGain.gain.value = 0.28;
            const chorusLfo = this.ctx.createOscillator();
            const chorusDepth = this.ctx.createGain();
            chorusLfo.frequency.value = 0.18;
            chorusDepth.gain.value = 0.004;
            chorusLfo.connect(chorusDepth);
            chorusDepth.connect(this.chorus.delayTime);
            chorusLfo.start();

            this.delayL = this.ctx.createDelay(2);
            this.delayR = this.ctx.createDelay(2);
            this.delayL.delayTime.value = 0.31;
            this.delayR.delayTime.value = 0.47;
            const fbL = this.ctx.createGain();
            const fbR = this.ctx.createGain();
            fbL.gain.value = 0.32;
            fbR.gain.value = 0.28;
            const panL = this.ctx.createStereoPanner();
            const panR = this.ctx.createStereoPanner();
            panL.pan.value = -0.72;
            panR.pan.value = 0.72;

            const wetFilter = this.ctx.createBiquadFilter();
            wetFilter.type = 'lowpass';
            wetFilter.frequency.value = 2800;
            wetFilter.Q.value = 0.6;

            this.convolver = this.ctx.createConvolver();
            this.convolver.buffer = this.makeImpulse(3.8, 2.1);

            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.value = -16;
            this.compressor.knee.value = 20;
            this.compressor.ratio.value = 2.8;
            this.compressor.attack.value = 0.03;
            this.compressor.release.value = 0.32;

            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 256;

            this.master.connect(this.warmth);
            this.warmth.connect(air);
            air.connect(saturator);
            saturator.connect(this.panner);
            this.panner.connect(this.dry);
            this.panner.connect(this.chorus);
            this.chorus.connect(chorusGain);
            chorusGain.connect(this.wet);
            this.panner.connect(this.delayL);
            this.panner.connect(this.delayR);
            this.delayL.connect(fbL);
            this.delayR.connect(fbR);
            fbL.connect(this.delayR);
            fbR.connect(this.delayL);
            this.delayL.connect(panL);
            this.delayR.connect(panR);
            panL.connect(wetFilter);
            panR.connect(wetFilter);
            wetFilter.connect(this.wet);
            this.panner.connect(this.convolver);
            this.convolver.connect(wetFilter);

            this.dry.connect(this.compressor);
            this.wet.connect(this.compressor);
            this.compressor.connect(this.analyser);
            this.analyser.connect(this.ctx.destination);
            this.pumpBass();
        }
        if (this.ctx.state === 'suspended') await this.ctx.resume();
    }

    private makeWarmCurve(): Float32Array<ArrayBuffer> {
        const curve = new Float32Array(new ArrayBuffer(256 * 4));
        for (let i = 0; i < 256; i++) {
            const x = (i / 255) * 2 - 1;
            curve[i] = Math.tanh(x * 1.35);
        }
        return curve;
    }

    private makeImpulse(seconds: number, decay: number): AudioBuffer {
        const rate = this.ctx!.sampleRate;
        const length = Math.floor(rate * seconds);
        const buffer = this.ctx!.createBuffer(2, length, rate);
        for (let c = 0; c < 2; c++) {
            const data = buffer.getChannelData(c);
            let last = 0;
            for (let i = 0; i < length; i++) {
                const noise = Math.random() * 2 - 1;
                last = last * 0.42 + noise * 0.58;
                data[i] = last * Math.pow(1 - i / length, decay) * (c === 0 ? 1 : 0.9);
            }
        }
        return buffer;
    }

    private updateSpace(planetId: PlanetId, reverb: number): void {
        if (!this.ctx || !this.panner || !this.wet || !this.dry) return;
        const pos = this.store.spatialPos();
        const planet = PLANET_BY_ID[planetId];
        const fallbackX = ((planet?.orbitIndex ?? 4) - 4.5) * 4;
        const x = Number.isFinite(pos.x) ? pos.x : fallbackX;
        const now = this.ctx.currentTime;
        this.panner.positionX.setTargetAtTime(x, now, 0.35);
        this.panner.positionY.setTargetAtTime(pos.y + 0.4, now, 0.35);
        this.panner.positionZ.setTargetAtTime(pos.z, now, 0.35);
        this.wet.gain.setTargetAtTime(0.34 + reverb * 0.5, now, 0.3);
        this.dry.gain.setTargetAtTime(0.78 - reverb * 0.16, now, 0.3);
        if (this.delayL && this.delayR) {
            this.delayL.delayTime.setTargetAtTime(0.26 + reverb * 0.2, now, 0.3);
            this.delayR.delayTime.setTargetAtTime(0.4 + reverb * 0.24, now, 0.3);
        }
    }

    private setMasterGain(value: number): void {
        if (!this.master || !this.ctx) return;
        this.master.gain.setTargetAtTime(value, this.ctx.currentTime, 0.12);
    }

    private rebuildGraph(planetId: PlanetId): void {
        if (!this.ctx || !this.master) return;
        this.teardownGraphOnly();

        const planet = PLANET_BY_ID[planetId];
        const music = this.store.music();
        const now = this.ctx.currentTime;
        const root = 98 + (planet?.orbitIndex ?? 3) * 8;

        const padFilter = this.ctx.createBiquadFilter();
        padFilter.type = 'lowpass';
        padFilter.frequency.value = 640 + music.brightness * 1200;
        padFilter.Q.value = 0.65;

        const padGain = this.ctx.createGain();
        padGain.gain.value = 0.22 + music.reverb * 0.08;

        for (const detune of [-11, -3, 4, 9]) {
            const osc = this.ctx.createOscillator();
            osc.type = planet?.signature === 'glitch' ? 'triangle' : 'sine';
            osc.frequency.value = root;
            osc.detune.value = detune;
            osc.connect(padFilter);
            osc.start(now);
            this.nodes.push(osc);
        }

        const fifth = this.ctx.createOscillator();
        fifth.type = 'triangle';
        fifth.frequency.value = root * 1.5;
        fifth.detune.value = 3;
        const fifthGain = this.ctx.createGain();
        fifthGain.gain.value = 0.28;
        fifth.connect(fifthGain);
        fifthGain.connect(padFilter);
        fifth.start(now);

        const sub = this.ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.value = root / 2;
        const subGain = this.ctx.createGain();
        subGain.gain.value = 0.22 + music.bassWeight * 0.24;
        sub.connect(subGain);
        subGain.connect(padFilter);
        sub.start(now);

        padFilter.connect(padGain);
        padGain.connect(this.master);
        this.nodes.push(fifth, fifthGain, sub, subGain, padFilter, padGain);

        const scale = [0, 2, 4, 7, 9, 12];
        const interval = Math.max(160, 680 / Math.max(0.4, music.tempo));
        let step = 0;
        const timer = window.setInterval(() => {
            if (!this.ctx || !this.master || this.store.music().muted) return;
            const t = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            const tone = this.ctx.createBiquadFilter();
            tone.type = 'lowpass';
            tone.frequency.value = 1100 + music.brightness * 1400;
            const note = scale[step % scale.length];
            step += planet?.signature === 'glitch' ? 2 : 1;
            osc.type = 'triangle';
            osc.frequency.value = root * 2 * Math.pow(2, note / 12);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.exponentialRampToValueAtTime(0.06 * music.intensity, t + 0.08);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7 + music.reverb * 0.5);
            osc.connect(tone);
            tone.connect(g);
            g.connect(this.master);
            osc.start(t);
            osc.stop(t + 1.3);
        }, interval);
        this.timers.push(timer);

        if ((planet?.musicDefaults.bassWeight ?? 0) > 0.4) {
            const bassTimer = window.setInterval(() => {
                if (!this.ctx || !this.master || this.store.music().muted) return;
                const t = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.frequency.value = 46;
                osc.type = 'sine';
                g.gain.setValueAtTime(0.0001, t);
                g.gain.exponentialRampToValueAtTime(0.18 * music.bassWeight, t + 0.05);
                g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
                osc.connect(g);
                g.connect(this.master);
                osc.start(t);
                osc.stop(t + 0.85);
            }, interval * 2);
            this.timers.push(bassTimer);
        }
    }

    private pumpBass(): void {
        const data = new Uint8Array(this.analyser?.frequencyBinCount ?? 0);
        const tick = () => {
            this.raf = requestAnimationFrame(tick);
            if (!this.analyser) return;
            this.analyser.getByteFrequencyData(data);
            const bassBins = data.slice(0, 8);
            const avg = bassBins.reduce((a, b) => a + b, 0) / Math.max(bassBins.length, 1) / 255;
            this.store.setBassLevel(avg);
            if (this.store.audioUnlocked() && !this.store.music().muted) {
                this.updateSpace(this.store.state().selectedPlanet, this.store.music().reverb);
            }
        };
        this.raf = requestAnimationFrame(tick);
    }

    private teardownGraphOnly(): void {
        for (const t of this.timers) clearInterval(t);
        this.timers = [];
        for (const node of this.nodes) {
            try {
                if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
                    (node as OscillatorNode).stop();
                }
                node.disconnect();
            } catch {
                /* already stopped */
            }
        }
        this.nodes = [];
    }
}
