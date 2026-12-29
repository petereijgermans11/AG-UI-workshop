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
import { SceneStore } from '../../../core/scene/scene-store';
import {
    createAtmosphereMaterial,
    createNebulaTexture,
    createPlanetMaps,
    createRingTexture,
    createSunMaterial,
} from './planet-look';

interface PlanetMesh {
    id: PlanetId;
    group: THREE.Group;
    mesh: THREE.Mesh;
    atmosphere: THREE.Mesh;
    clouds?: THREE.Mesh;
    moons: THREE.Mesh[];
    orbitRadius: number;
    inclination: number;
    angle: number;
    speed: number;
    visualRadius: number;
    rings?: THREE.Mesh;
}

const INCLINATION: Record<PlanetId, number> = {
    mercury: 0.18,
    venus: 0.08,
    earth: 0.04,
    mars: 0.06,
    jupiter: 0.05,
    saturn: 0.07,
    uranus: 0.03,
    neptune: 0.05,
};

const AXIAL_TILT: Record<PlanetId, number> = {
    mercury: 0.03,
    venus: 0.05,
    earth: 0.41,
    mars: 0.44,
    jupiter: 0.05,
    saturn: 0.47,
    uranus: 1.71,
    neptune: 0.49,
};

@Component({
    selector: 'app-universe-scene',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<canvas #canvas class="universe-canvas" aria-label="Solaris universum"></canvas>`,
    styles: `
        :host {
            display: block;
            position: absolute;
            inset: 0;
        }
        .universe-canvas {
            width: 100%;
            height: 100%;
            display: block;
            cursor: grab;
        }
    `,
    host: {
        '(window:resize)': 'onResize()',
    },
})
export class UniverseScene implements OnDestroy {
    private readonly store = inject(SceneStore);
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

        this.buildSky();
        this.buildStars();
        this.buildSun();
        this.buildPlanets();
        this.buildAsteroids();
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
                this.store.setAttractMode(false);
                void this.agent.selectPlanet(found.id);
            }
        }
    };

    private buildSky(): void {
        if (!this.scene) return;
        const nebula = createNebulaTexture();
        this.textures.push(nebula);
        const sky = new THREE.Mesh(
            new THREE.SphereGeometry(320, 32, 32),
            new THREE.MeshBasicMaterial({
                map: nebula,
                side: THREE.BackSide,
                depthWrite: false,
                fog: false,
            })
        );
        this.scene.add(sky);
    }

    private buildStars(): void {
        if (!this.scene) return;
        const quality = this.store.quality();
        const counts = quality === 'low' ? [700, 280, 110] : quality === 'high' ? [2200, 1000, 420] : [1400, 620, 240];
        const colors = [0xfff4d8, 0xffc8ff, 0x9ad8ff];
        counts.forEach((count, layer) => {
            const positions = new Float32Array(count * 3);
            for (let i = 0; i < count; i++) {
                const r = 70 + layer * 46 + Math.random() * 90;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
                positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
                positions[i * 3 + 2] = r * Math.cos(phi);
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const mat = new THREE.PointsMaterial({
                color: colors[layer],
                size: 0.22 + layer * 0.12,
                sizeAttenuation: true,
                transparent: true,
                opacity: 0.9 - layer * 0.16,
                depthWrite: false,
            });
            const points = new THREE.Points(geo, mat);
            this.scene!.add(points);
            this.starLayers.push(points);
        });
    }

    private buildSun(): void {
        if (!this.scene) return;
        this.sunMat = createSunMaterial();
        this.sun = new THREE.Mesh(new THREE.SphereGeometry(3.15, 64, 64), this.sunMat);
        this.scene.add(this.sun);

        const corona = new THREE.Mesh(
            new THREE.SphereGeometry(4.4, 32, 32),
            new THREE.MeshBasicMaterial({
                color: 0xff8a1a,
                transparent: true,
                opacity: 0.18,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
            })
        );
        this.sun.add(corona);

        const halo = new THREE.Mesh(
            new THREE.SphereGeometry(7.2, 32, 32),
            new THREE.MeshBasicMaterial({
                color: 0xffc056,
                transparent: true,
                opacity: 0.06,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.BackSide,
            })
        );
        this.sun.add(halo);

        const flare = new THREE.Mesh(
            new THREE.SphereGeometry(11, 24, 24),
            new THREE.MeshBasicMaterial({
                color: 0xff7a2a,
                transparent: true,
                opacity: 0.025,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.BackSide,
            })
        );
        this.sun.add(flare);

        this.sunLight = new THREE.PointLight(0xffc48a, 58, 280, 1.05);
        this.scene.add(this.sunLight);
        this.scene.add(new THREE.AmbientLight(0x2a2048, 0.16));
        this.scene.add(new THREE.HemisphereLight(0x7aa6ff, 0x2a1208, 0.22));
    }

    private buildPlanets(): void {
        if (!this.scene) return;
        for (const data of PLANETS) {
            const group = new THREE.Group();
            const radius = data.size * 1.08;
            const maps = createPlanetMaps(data);
            this.textures.push(maps.map, maps.normalMap);
            if (maps.roughnessMap) this.textures.push(maps.roughnessMap);
            if (maps.clouds) this.textures.push(maps.clouds);

            const mat = new THREE.MeshStandardMaterial({
                map: maps.map,
                normalMap: maps.normalMap,
                normalScale: new THREE.Vector2(
                    data.signature === 'dust' || data.signature === 'swift' ? 1.15 : 0.45,
                    data.signature === 'dust' || data.signature === 'swift' ? 1.15 : 0.45
                ),
                roughnessMap: maps.roughnessMap,
                color: 0xffffff,
                emissive: new THREE.Color(data.accent),
                emissiveIntensity: 0.045,
                roughness: data.signature === 'ocean' ? 0.38 : 0.58,
                metalness: data.signature === 'swift' ? 0.32 : 0.08,
            });
            const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 64), mat);
            mesh.rotation.z = AXIAL_TILT[data.id];
            group.add(mesh);

            let clouds: THREE.Mesh | undefined;
            if (maps.clouds) {
                clouds = new THREE.Mesh(
                    new THREE.SphereGeometry(radius * 1.035, 48, 48),
                    new THREE.MeshStandardMaterial({
                        map: maps.clouds,
                        transparent: true,
                        opacity: 0.72,
                        depthWrite: false,
                        roughness: 1,
                        metalness: 0,
                    })
                );
                clouds.rotation.z = AXIAL_TILT[data.id];
                group.add(clouds);
            }

            const atmosphere = new THREE.Mesh(
                new THREE.SphereGeometry(radius * 1.18, 32, 32),
                createAtmosphereMaterial(data.accent)
            );
            group.add(atmosphere);

            let rings: THREE.Mesh | undefined;
            if (data.signature === 'rings') {
                const ringTex = createRingTexture();
                this.textures.push(ringTex);
                rings = new THREE.Mesh(
                    new THREE.RingGeometry(radius * 1.28, radius * 2.55, 128),
                    new THREE.MeshBasicMaterial({
                        map: ringTex,
                        color: 0xffe2a8,
                        side: THREE.DoubleSide,
                        transparent: true,
                        opacity: 0.94,
                        depthWrite: false,
                    })
                );
                this.remapRingUvs(rings.geometry, radius * 1.28, radius * 2.55);
                rings.rotation.x = Math.PI / 2.05;
                rings.rotation.z = AXIAL_TILT[data.id] * 0.4;
                group.add(rings);
            }

            const moons: THREE.Mesh[] = [];
            const moonCount = data.id === 'jupiter' || data.id === 'saturn' ? 3 : data.id === 'earth' || data.id === 'mars' ? 1 : 0;
            for (let i = 0; i < moonCount; i++) {
                const moon = new THREE.Mesh(
                    new THREE.SphereGeometry(0.14 + i * 0.035, 20, 20),
                    new THREE.MeshStandardMaterial({ color: 0xe4ddd0, roughness: 0.78, metalness: 0.04 })
                );
                moon.userData = { radius: radius * (1.85 + i * 0.48), speed: 0.8 + i * 0.35, phase: i * 1.7 };
                group.add(moon);
                moons.push(moon);
            }

            const inclination = INCLINATION[data.id];
            const orbitGeo = new THREE.BufferGeometry().setFromPoints(
                Array.from({ length: 180 }, (_, i) => {
                    const a = (i / 180) * Math.PI * 2;
                    return new THREE.Vector3(
                        Math.cos(a) * data.orbitRadius,
                        Math.sin(a) * data.orbitRadius * Math.sin(inclination),
                        Math.sin(a) * data.orbitRadius * Math.cos(inclination)
                    );
                })
            );
            const orbitMat = new THREE.LineBasicMaterial({
                color: new THREE.Color(data.accent),
                transparent: true,
                opacity: 0.22,
            });
            const orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
            this.scene.add(orbitLine);
            this.orbitLines.push(orbitLine);

            const angle = (data.orbitIndex / PLANETS.length) * Math.PI * 2;
            this.placeOnOrbit(group, data.orbitRadius, inclination, angle);
            this.scene.add(group);

            this.planets.push({
                id: data.id,
                group,
                mesh,
                atmosphere,
                clouds,
                moons,
                orbitRadius: data.orbitRadius,
                inclination,
                angle,
                speed: 0.12 / data.orbitIndex,
                visualRadius: radius,
                rings,
            });
        }
    }

    private buildAsteroids(): void {
        if (!this.scene || this.store.quality() === 'low') return;
        const count = this.store.quality() === 'high' ? 280 : 160;
        const mesh = new THREE.InstancedMesh(
            new THREE.IcosahedronGeometry(0.09, 0),
            new THREE.MeshStandardMaterial({ color: 0xb09578, roughness: 0.86, metalness: 0.12 }),
            count
        );
        const dummy = new THREE.Object3D();
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const r = 16.4 + Math.random() * 2.4;
            dummy.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.8, Math.sin(a) * r);
            dummy.rotation.set(Math.random(), Math.random(), Math.random());
            dummy.scale.setScalar(0.6 + Math.random() * 1.5);
            dummy.updateMatrix();
            mesh.setMatrixAt(i, dummy.matrix);
        }
        this.asteroids = mesh;
        this.scene.add(mesh);
    }

    private remapRingUvs(geometry: THREE.BufferGeometry, inner: number, outer: number): void {
        const pos = geometry.getAttribute('position');
        const uv = geometry.getAttribute('uv');
        const span = Math.max(outer - inner, 0.0001);
        for (let i = 0; i < pos.count; i++) {
            const r = Math.hypot(pos.getX(i), pos.getY(i));
            uv.setXY(i, (r - inner) / span, 0.5);
        }
        uv.needsUpdate = true;
    }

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
            velocities: Array.from({ length: count }, () =>
                new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10)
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
