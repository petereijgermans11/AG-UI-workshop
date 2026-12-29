import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    effect,
    inject,
    OnDestroy,
    viewChild,
} from '@angular/core';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { PLANETS } from '../../../data/planets';
import type { PlanetId } from '../../../core/scene/scene.model';
import { SolarisAgent } from '../../../core/agui/solaris-agent';
import { SceneActions } from '../../../core/scene/scene-actions';
import { SceneStore } from '../../../core/scene/scene-store';
import { UniverseSceneBuilder, type PlanetMesh } from './universe-scene-builder';

@Component({
    selector: 'app-universe-scene',
    changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './universe-scene.html',
    styleUrl: './universe-scene.scss',
})
export class UniverseScene implements OnDestroy {
    private readonly store = inject(SceneStore);
    private readonly actions = inject(SceneActions);
    private readonly agent = inject(SolarisAgent);
    private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

    private renderer?: THREE.WebGLRenderer;
    private composer?: EffectComposer;
    private bloom?: UnrealBloomPass;
    private scene?: THREE.Scene;
    private camera?: THREE.PerspectiveCamera;
    private sun?: THREE.Mesh;
    private sunMat?: THREE.ShaderMaterial;
    private sunLight?: THREE.PointLight;
    private planets: PlanetMesh[] = [];
    private starLayers: THREE.Points[] = [];
    private orbitLines: THREE.Line[] = [];
    private asteroids?: THREE.InstancedMesh;
    private explosionParticles?: THREE.Points;
    private textures: THREE.Texture[] = [];
    private raf = 0;
    private resizeObserver?: ResizeObserver;
    private clock = new THREE.Clock();
    private camTarget = new THREE.Vector3(8, 0, 0);
    private camLook = new THREE.Vector3(8, 0, 0);
    private camGoal = new THREE.Vector3(18, 14, 28);
    private drift = 0;
    private disposed = false;
    private readonly scratchPos = new THREE.Vector3();
    private readonly scratchRadial = new THREE.Vector3();
    private readonly scratchTangent = new THREE.Vector3();

    constructor() {
        afterNextRender(() => this.init());

        effect(() => {
            const selected = this.store.state().selectedPlanet;
            this.highlightOrbits(selected);
        });

        effect(() => {
            const showRings = this.store.state().showRings;
            for (const p of this.planets) {
                if (p.rings) p.rings.visible = showRings;
            }
        });

        effect(() => {
            const showMoons = this.store.state().showMoons;
            for (const p of this.planets) {
                for (const moon of p.moons) moon.visible = showMoons;
            }
        });

        effect(() => {
            const explosion = this.store.state().explosionPlanet;
            if (explosion) this.spawnExplosion(explosion);
        });

        effect(() => {
            const mood = this.store.mood();
            if (!this.scene) return;
            const grades: Record<string, number> = {
                mysterious: 0x120a22,
                epic: 0x16080c,
                dreamy: 0x06101c,
                dark: 0x04040a,
            };
            this.scene.background = new THREE.Color(grades[mood] ?? 0x050510);
            this.scene.fog = new THREE.FogExp2(grades[mood] ?? 0x050510, 0.0032);
        });
    }

    ngOnDestroy(): void {
        this.disposed = true;
        cancelAnimationFrame(this.raf);
        this.resizeObserver?.disconnect();
        this.composer?.dispose();
        this.renderer?.dispose();
        for (const texture of this.textures) texture.dispose();
        this.canvasRef().nativeElement.removeEventListener('pointerdown', this.onPointer);
    }

    onResize(): void {
        const canvas = this.canvasRef()?.nativeElement;
        if (!canvas || !this.camera || !this.renderer) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        this.camera.aspect = w / Math.max(h, 1);
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h, false);
        this.composer?.setSize(w, h);
    }

    private init(): void {
        const canvas = this.canvasRef().nativeElement;
        this.resizeObserver = new ResizeObserver(() => this.onResize());
        this.resizeObserver.observe(canvas);
        const w = canvas.clientWidth || window.innerWidth;
        const h = canvas.clientHeight || window.innerHeight;

        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050510);
        this.scene.fog = new THREE.FogExp2(0x050510, 0.0032);

        this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 800);
        this.camera.position.set(18, 14, 28);

        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(w, h, false);
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.12;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        if (this.store.quality() !== 'low') {
            this.composer = new EffectComposer(this.renderer);
            this.composer.addPass(new RenderPass(this.scene, this.camera));
            this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.48, 0.38, 0.78);
            this.composer.addPass(this.bloom);
            this.composer.addPass(new OutputPass());
        }

        const builder = new UniverseSceneBuilder(this.scene, this.store.quality());
        builder.build();
        this.sun = builder.sun;
        this.sunMat = builder.sunMat;
        this.sunLight = builder.sunLight;
        this.planets = builder.planets;
        this.starLayers = builder.starLayers;
        this.orbitLines = builder.orbitLines;
        this.asteroids = builder.asteroids;
        this.textures = builder.textures;
        this.focusSelected();

        canvas.addEventListener('pointerdown', this.onPointer);
        this.animate();
    }

    private focusSelected(): void {
        const selected = this.store.state().selectedPlanet;
        this.highlightOrbits(selected);
        const planet = this.planets.find((p) => p.id === selected);
        if (planet) this.framePlanet(planet);
    }

    private framePlanet(planet: PlanetMesh): void {
        const pos = this.scratchPos.copy(planet.group.position);
        const span = planet.rings ? planet.visualRadius * 2.7 : planet.visualRadius;
        const pull = Math.max(13, span * 6.5);
        this.scratchRadial.copy(pos);
        if (this.scratchRadial.lengthSq() < 0.001) this.scratchRadial.set(0, 0, 1);
        this.scratchRadial.normalize();
        this.scratchTangent.set(-this.scratchRadial.z, 0, this.scratchRadial.x).normalize();
        this.camLook.copy(pos).addScaledVector(this.scratchTangent, -span * 0.22);
        this.camLook.y += span * 0.12;
        this.camGoal
            .copy(pos)
            .addScaledVector(this.scratchRadial, -pull * 0.18)
            .addScaledVector(this.scratchTangent, pull * 0.86)
            .add(new THREE.Vector3(0, pull * 0.38, 0));
        this.store.setSpatialPos(pos.x, pos.y, pos.z);
    }

    private readonly onPointer = (event: PointerEvent): void => {
        if (!this.camera || !this.renderer || !this.scene) return;
        const rect = this.canvasRef().nativeElement.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(x, y), this.camera);
        const meshes = this.planets.map((p) => p.mesh);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits[0]) {
            const found = this.planets.find((p) => p.mesh === hits[0].object);
            if (found) {
                this.actions.setAttractMode(false);
                void this.agent.selectPlanet(found.id);
            }
        }
    };

    private highlightOrbits(selected: PlanetId): void {
        this.orbitLines.forEach((line, i) => {
            const mat = line.material as THREE.LineBasicMaterial;
            const isSel = PLANETS[i]?.id === selected;
            mat.opacity = isSel ? 0.78 : 0.18;
            mat.color.set(isSel ? PLANETS[i].accent : PLANETS[i].color);
        });
    }

    private planetWorldPos(planet: PlanetMesh): THREE.Vector3 {
        return planet.group.position.clone();
    }

    private placeOnOrbit(group: THREE.Group, radius: number, inclination: number, angle: number): void {
        group.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius * Math.sin(inclination),
            Math.sin(angle) * radius * Math.cos(inclination)
        );
    }

    private spawnExplosion(id: PlanetId): void {
        if (!this.scene) return;
        const planet = this.planets.find((p) => p.id === id);
        if (!planet) return;
        if (this.explosionParticles) {
            this.scene.remove(this.explosionParticles);
            this.explosionParticles.geometry.dispose();
        }
        const count = this.store.quality() === 'low' ? 60 : 180;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const base = this.planetWorldPos(planet);
        const data = PLANETS.find((p) => p.id === id)!;
        const c1 = new THREE.Color(data.color);
        const c2 = new THREE.Color(data.accent);
        for (let i = 0; i < count; i++) {
            positions[i * 3] = base.x;
            positions[i * 3 + 1] = base.y;
            positions[i * 3 + 2] = base.z;
            const mix = i % 2 === 0 ? c1 : c2;
            colors[i * 3] = mix.r;
            colors[i * 3 + 1] = mix.g;
            colors[i * 3 + 2] = mix.b;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.PointsMaterial({
            size: 0.42,
            vertexColors: true,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });
        this.explosionParticles = new THREE.Points(geo, mat);
        this.explosionParticles.userData = {
            velocities: Array.from(
                { length: count },
                () =>
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 10,
                        (Math.random() - 0.5) * 10,
                        (Math.random() - 0.5) * 10
                    )
            ),
            life: 1,
        };
        this.scene.add(this.explosionParticles);
    }

    private animate = (): void => {
        if (this.disposed) return;
        this.raf = requestAnimationFrame(this.animate);
        const dt = this.clock.getDelta();
        const t = this.clock.elapsedTime;
        const scale = this.store.timeScale();
        const bass = this.store.bassLevel();
        const eclipse = this.store.eclipseActive();

        if (this.sun && this.sunMat) {
            this.sunMat.uniforms['uTime'].value = t;
            this.sunMat.uniforms['uBass'].value = bass;
            const pulse = 1 + Math.sin(t * 2.1) * 0.05 + bass * 0.16;
            this.sun.scale.setScalar(eclipse ? 1.75 : pulse);
            this.sun.rotation.y += dt * 0.08;
            if (this.sunLight) this.sunLight.intensity = eclipse ? 8 : 56 + bass * 12;
        }

        for (const planet of this.planets) {
            planet.angle += planet.speed * scale * dt;
            this.placeOnOrbit(planet.group, planet.orbitRadius, planet.inclination, planet.angle);
            planet.mesh.rotation.y += dt * 0.32 * scale;
            if (planet.clouds) planet.clouds.rotation.y += dt * 0.46 * scale;
            planet.atmosphere.rotation.y -= dt * 0.08 * scale;
            if (planet.rings) planet.rings.rotation.z += dt * 0.08 * scale * (1 + bass);
            for (const moon of planet.moons) {
                const radius = moon.userData['radius'] as number;
                const speed = moon.userData['speed'] as number;
                const phase = moon.userData['phase'] as number;
                const a = t * speed * scale + phase;
                moon.position.set(Math.cos(a) * radius, Math.sin(a * 0.6) * 0.18, Math.sin(a) * radius);
            }
            const selected = planet.id === this.store.state().selectedPlanet;
            planet.mesh.scale.setScalar(selected ? 1.08 + bass * 0.12 : 1 + bass * 0.03);
            planet.atmosphere.scale.setScalar(selected ? 1.1 + bass * 0.1 : 1);
        }

        if (this.asteroids) this.asteroids.rotation.y += dt * 0.03 * scale;

        this.starLayers.forEach((layer, i) => {
            layer.rotation.y += dt * 0.012 * (i + 1) * (eclipse ? 3 : 1);
        });

        if (this.explosionParticles) {
            const pos = this.explosionParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
            const velocities = this.explosionParticles.userData['velocities'] as THREE.Vector3[];
            let life = this.explosionParticles.userData['life'] as number;
            life -= dt * 0.7;
            this.explosionParticles.userData['life'] = life;
            for (let i = 0; i < velocities.length; i++) {
                pos.setX(i, pos.getX(i) + velocities[i].x * dt);
                pos.setY(i, pos.getY(i) + velocities[i].y * dt);
                pos.setZ(i, pos.getZ(i) + velocities[i].z * dt);
            }
            pos.needsUpdate = true;
            (this.explosionParticles.material as THREE.PointsMaterial).opacity = Math.max(0, life);
            if (life <= 0) {
                this.scene?.remove(this.explosionParticles);
                this.explosionParticles = undefined;
            }
        }

        this.drift += dt;
        if (this.camera) {
            const selected = this.planets.find((p) => p.id === this.store.state().selectedPlanet);
            if (selected) this.framePlanet(selected);
            const driftOffset = new THREE.Vector3(
                Math.sin(this.drift * 0.32) * 0.35,
                Math.cos(this.drift * 0.24) * 0.18,
                Math.sin(this.drift * 0.18) * 0.16
            );
            this.camTarget.lerp(this.camLook, 1 - Math.exp(-dt * 1.8));
            this.camera.position.lerp(this.camGoal.clone().add(driftOffset), 1 - Math.exp(-dt * 1.5));
            this.camera.lookAt(this.camTarget);
            this.renderer!.toneMappingExposure = eclipse ? 0.42 : 1.12;
        }

        if (this.bloom) this.bloom.strength = eclipse ? 1.2 : 0.42 + bass * 0.28;

        if (this.composer) this.composer.render();
        else this.renderer?.render(this.scene!, this.camera!);
    };
}
