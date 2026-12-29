import * as THREE from 'three';
import type { PlanetData } from '../../../data/planets';

export interface PlanetMaps {
    map: THREE.CanvasTexture;
    normalMap: THREE.CanvasTexture;
    roughnessMap?: THREE.CanvasTexture;
    clouds?: THREE.CanvasTexture;
}

function hex(color: string): THREE.Color {
    return new THREE.Color(color);
}

function hash(x: number, y: number): number {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
}

function fade(t: number): number {
    return t * t * (3 - 2 * t);
}

function valueNoise(x: number, y: number): number {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = fade(x - x0);
    const fy = fade(y - y0);
    const n00 = hash(x0, y0);
    const n10 = hash(x0 + 1, y0);
    const n01 = hash(x0, y0 + 1);
    const n11 = hash(x0 + 1, y0 + 1);
    return THREE.MathUtils.lerp(THREE.MathUtils.lerp(n00, n10, fx), THREE.MathUtils.lerp(n01, n11, fx), fy);
}

function fbm(x: number, y: number, octaves = 5): number {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
        sum += valueNoise(x * freq, y * freq) * amp;
        freq *= 2.03;
        amp *= 0.5;
    }
    return sum;
}

function makeTexture(canvas: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
}

function writeNormalMap(height: Float32Array, size: number, strength: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
            const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
            const nx = -dx;
            const ny = -dy;
            const nz = 1;
            const len = Math.hypot(nx, ny, nz) || 1;
            const i = (y * size + x) * 4;
            img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
            img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
            img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
            img.data[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return makeTexture(canvas, false);
}

export function createPlanetMaps(planet: PlanetData): PlanetMaps {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const height = new Float32Array(size * size);
    const base = hex(planet.color);
    const accent = hex(planet.accent);

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size;
            const v = y / size;
            const n = fbm(u * 8, v * 8);
            const n2 = fbm(u * 18 + 4, v * 16);
            const n3 = fbm(u * 36, v * 28 + 2, 3);
            let r = base.r;
            let g = base.g;
            let b = base.b;
            let h = n;

            if (planet.id === 'jupiter') {
                const swirl = fbm(u * 6 + n * 1.4, v * 10, 4);
                const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 22 + swirl * 5);
                const cream = [1, 0.86, 0.58];
                const amber = [0.96, 0.52, 0.18];
                const rust = [0.72, 0.24, 0.1];
                const mixA = band > 0.55 ? cream : amber;
                const mixB = band > 0.78 ? rust : mixA;
                r = mixB[0] * (0.82 + n2 * 0.22);
                g = mixB[1] * (0.8 + n * 0.2);
                b = mixB[2] * (0.75 + n3 * 0.25);
                const dx = u - 0.66;
                const dy = v - 0.57;
                if (dx * dx * 3.4 + dy * dy * 9 < 0.014) {
                    r = 0.86;
                    g = 0.22;
                    b = 0.1;
                }
                h = band * 0.35 + n2 * 0.2;
            } else if (planet.id === 'saturn') {
                const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 16 + n * 3);
                r = THREE.MathUtils.lerp(1.0, 0.86, band) * (0.92 + n2 * 0.1);
                g = THREE.MathUtils.lerp(0.78, 0.52, band) * (0.92 + n * 0.08);
                b = THREE.MathUtils.lerp(0.32, 0.14, band);
                h = band * 0.22 + n3 * 0.08;
            } else if (planet.signature === 'ocean') {
                const landMask = fbm(u * 5.5, v * 4.2, 6);
                const land = landMask > 0.52;
                const ice = v < 0.1 || v > 0.9 || n3 > 0.86;
                if (ice) {
                    r = 0.86;
                    g = 0.93;
                    b = 1;
                    h = 0.72;
                } else if (land) {
                    r = 0.16 + n2 * 0.28;
                    g = 0.42 + n * 0.38;
                    b = 0.12 + n3 * 0.1;
                    h = 0.55 + landMask * 0.4;
                } else {
                    r = 0.02;
                    g = 0.22 + n2 * 0.18;
                    b = 0.72 + n * 0.28;
                    h = 0.18 + n3 * 0.08;
                }
            } else if (planet.id === 'mars') {
                r = 0.78 + n * 0.22;
                g = 0.22 + n2 * 0.18;
                b = 0.08 + n3 * 0.08;
                if (n2 > 0.62) {
                    r *= 0.62;
                    g *= 0.45;
                    b *= 0.4;
                }
                h = n * 0.7 + n3 * 0.3;
            } else if (planet.id === 'mercury') {
                r = 0.92 + n * 0.08;
                g = 0.48 + n2 * 0.22;
                b = 0.18 + n3 * 0.1;
                if (n3 > 0.72) {
                    r *= 0.55;
                    g *= 0.42;
                    b *= 0.32;
                }
                h = n2 * 0.5 + n3 * 0.5;
            } else if (planet.signature === 'haze') {
                const swirl = 0.5 + 0.5 * Math.sin((u * 8 + n * 4) * Math.PI + v * 10);
                r = THREE.MathUtils.lerp(1, 0.92, swirl);
                g = THREE.MathUtils.lerp(0.62, 0.38, n);
                b = THREE.MathUtils.lerp(0.18, 0.08, n2);
                h = swirl * 0.25 + n * 0.2;
            } else if (planet.id === 'uranus') {
                const haze = 0.55 + n * 0.35;
                r = 0.18 * haze;
                g = 0.92 * haze + 0.08;
                b = 0.86 * haze + 0.1;
                h = n2 * 0.18;
            } else if (planet.id === 'neptune') {
                const storm = fbm(u * 7 + 2, v * 9, 4);
                r = 0.08 + storm * 0.12;
                g = 0.22 + n * 0.2;
                b = 0.78 + storm * 0.22;
                if (n3 > 0.78) {
                    r = 0.72;
                    g = 0.86;
                    b = 1;
                }
                h = storm * 0.28;
            } else {
                r = THREE.MathUtils.lerp(base.r, accent.r, n * 0.55);
                g = THREE.MathUtils.lerp(base.g, accent.g, n2 * 0.45);
                b = THREE.MathUtils.lerp(base.b, accent.b, 0.2 + n * 0.35);
            }

            const i = (y * size + x) * 4;
            img.data[i] = Math.min(255, r * 255);
            img.data[i + 1] = Math.min(255, g * 255);
            img.data[i + 2] = Math.min(255, b * 255);
            img.data[i + 3] = 255;
            height[y * size + x] = h;
        }
    }
    ctx.putImageData(img, 0, 0);

    const rocky = planet.signature === 'dust' || planet.signature === 'swift' || planet.signature === 'ocean';
    const maps: PlanetMaps = {
        map: makeTexture(canvas, true),
        normalMap: writeNormalMap(height, size, rocky ? 3.4 : 1.3),
    };

    if (planet.signature === 'ocean') {
        maps.clouds = createCloudTexture();
        maps.roughnessMap = createOceanRoughness(height, size);
    }
    return maps;
}

function createOceanRoughness(height: Float32Array, size: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < height.length; i++) {
        const ocean = height[i] < 0.4;
        const v = ocean ? 40 : 190;
        img.data[i * 4] = v;
        img.data[i * 4 + 1] = v;
        img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return makeTexture(canvas, false);
}

export function createCloudTexture(): THREE.CanvasTexture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size;
            const v = y / size;
            const c = fbm(u * 7, v * 5, 5);
            const a = Math.max(0, c - 0.48) * 2.2;
            const i = (y * size + x) * 4;
            img.data[i] = 255;
            img.data[i + 1] = 255;
            img.data[i + 2] = 255;
            img.data[i + 3] = Math.min(255, a * 210);
        }
    }
    ctx.putImageData(img, 0, 0);
    return makeTexture(canvas, true);
}

export function createSunMaterial(): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uBass: { value: 0 },
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vPos;
            varying vec3 vView;
            void main() {
                vNormal = normalize(normalMatrix * normal);
                vPos = position;
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vView = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform float uTime;
            uniform float uBass;
            varying vec3 vNormal;
            varying vec3 vPos;
            varying vec3 vView;
            float hash(vec3 p) {
                return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
            }
            void main() {
                float n = sin(vPos.x * 7.0 + uTime * 1.6) * sin(vPos.y * 6.0 - uTime * 1.1) * sin(vPos.z * 8.0 + uTime * 0.7);
                float gran = hash(floor(vPos * 14.0 + uTime * 0.4));
                float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 1.15);
                vec3 core = vec3(1.0, 0.78, 0.32);
                vec3 mid = vec3(1.0, 0.42, 0.06);
                vec3 rim = vec3(1.0, 0.16, 0.02);
                vec3 col = mix(core, mid, 0.38 + n * 0.22 + gran * 0.12 + uBass * 0.18);
                col = mix(col, rim, fres);
                col += vec3(1.0, 0.55, 0.12) * (0.04 + uBass * 0.12);
                gl_FragColor = vec4(col, 1.0);
            }
        `,
    });
}

export function createAtmosphereMaterial(color: string): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: hex(color) },
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vView;
            void main() {
                vNormal = normalize(normalMatrix * normal);
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vView = normalize(-mv.xyz);
                gl_Position = projectionMatrix * mv;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            varying vec3 vNormal;
            varying vec3 vView;
            void main() {
                float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.1);
                gl_FragColor = vec4(uColor * (0.55 + fres), fres * 1.05);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
    });
}

export function createRingTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 1024, 0);
    g.addColorStop(0, 'rgba(255, 236, 190, 0)');
    g.addColorStop(0.08, 'rgba(255, 214, 140, 0.2)');
    g.addColorStop(0.18, 'rgba(255, 214, 130, 0.98)');
    g.addColorStop(0.32, 'rgba(168, 108, 48, 0.42)');
    g.addColorStop(0.4, 'rgba(255, 208, 120, 1)');
    g.addColorStop(0.52, 'rgba(70, 46, 22, 0.18)');
    g.addColorStop(0.62, 'rgba(255, 196, 110, 0.96)');
    g.addColorStop(0.78, 'rgba(214, 148, 64, 0.62)');
    g.addColorStop(0.9, 'rgba(255, 240, 200, 0.4)');
    g.addColorStop(1, 'rgba(255, 236, 190, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 64);
    for (let i = 0; i < 80; i++) {
        ctx.fillStyle = `rgba(255,255,230,${0.04 + (i % 5) * 0.02})`;
        ctx.fillRect(40 + i * 12, 0, 2, 64);
    }
    return makeTexture(canvas, true);
}

export function createNebulaTexture(): THREE.CanvasTexture {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, size, size);
    const blobs = [
        ['rgba(92, 48, 180, 0.28)', 280, 340, 260],
        ['rgba(28, 90, 180, 0.22)', 720, 420, 300],
        ['rgba(180, 70, 40, 0.14)', 500, 700, 240],
        ['rgba(40, 180, 170, 0.1)', 180, 760, 200],
    ] as const;
    for (const [color, x, y, r] of blobs) {
        const g = ctx.createRadialGradient(x, y, 10, x, y, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, size, size);
    }
    return makeTexture(canvas, true);
}
