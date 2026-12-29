import * as THREE from 'three';
import { PLANETS } from '../../../data/planets';
import type { PlanetId, QualityTier } from '../../../core/scene/scene.model';
import {
    createAtmosphereMaterial,
    createNebulaTexture,
    createPlanetMaps,
    createRingTexture,
    createSunMaterial,
} from './planet-look';

export interface PlanetMesh {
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

export class UniverseSceneBuilder {
    sun?: THREE.Mesh;
    sunMat?: THREE.ShaderMaterial;
    sunLight?: THREE.PointLight;
    planets: PlanetMesh[] = [];
    starLayers: THREE.Points[] = [];
    orbitLines: THREE.Line[] = [];
    asteroids?: THREE.InstancedMesh;
    textures: THREE.Texture[] = [];
    private readonly scene: THREE.Scene;

    constructor(
        scene: THREE.Scene,
        private readonly quality: QualityTier
    ) {
        this.scene = scene;
    }

    build(): void {
        this.buildSky();
        this.buildStars();
        this.buildSun();
        this.buildPlanets();
        this.buildAsteroids();
    }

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
        const quality = this.quality;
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
            const moonCount =
                data.id === 'jupiter' || data.id === 'saturn' ? 3 : data.id === 'earth' || data.id === 'mars' ? 1 : 0;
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
        if (!this.scene || this.quality === 'low') return;
        const count = this.quality === 'high' ? 280 : 160;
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

    private placeOnOrbit(group: THREE.Group, radius: number, inclination: number, angle: number): void {
        group.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius * Math.sin(inclination),
            Math.sin(angle) * radius * Math.cos(inclination)
        );
    }
}
