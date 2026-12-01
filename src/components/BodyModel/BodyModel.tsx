/* eslint-disable react/no-unknown-property -- Свойства объектов сцены Three.js. */
import { Text } from '@/components/Typography/Typography';
import type { MeasurementKey } from '@/types/bodyWeight';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Platform, StyleSheet, View } from 'react-native';
import { Box3, Color, Mesh, Vector3, type BufferGeometry, type Group, type MeshLambertMaterial, type WebGLProgramParametersWithUniforms } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Canvas, useFrame, useThree } from './BodyCanvas';

const zones: Readonly<Record<string, MeasurementKey | undefined>> = {
    chest: 'chest_cm', waist: 'waist_cm', hips: 'hips_cm',
    biceps: 'biceps_cm', thigh: 'thigh_cm', calf: 'calf_cm',
};

const muscleMasks: Partial<Record<MeasurementKey, number>> = {
    chest_cm: 1,
    biceps_cm: 2,
    thigh_cm: 3,
    waist_cm: 4,
    calf_cm: 5,
    hips_cm: 6,
};

const neutralColor = new Color('#a89e96');
const muscleColor = new Color('#ad3e48');

// Маски заданы в координатах модели и не зависят от границ треугольников GLB.
function addMuscleMask(shader: WebGLProgramParametersWithUniforms, mask: { value: number }) {
    shader.uniforms.muscleMask = mask;
    shader.uniforms.neutralBodyColor = { value: neutralColor };
    shader.vertexShader = 'varying vec3 bodyPoint;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbodyPoint = position;',
    );
    shader.fragmentShader = `
        varying vec3 bodyPoint;
        uniform float muscleMask;
        uniform vec3 neutralBodyColor;
        float muscleCoverage(vec3 point) {
            vec2 p = vec2(abs(point.x), point.y);
            vec2 center;
            vec2 radius;
            float slope;
            if (muscleMask < 1.5) {
                center = vec2(0.082, 0.457);
                radius = vec2(0.078, 0.095);
                slope = 0.20;
            } else if (muscleMask < 2.5) {
                center = vec2(0.222, 0.38);
                radius = vec2(0.040, 0.085);
                slope = -0.16;
            } else if (muscleMask < 3.5) {
                center = vec2(0.105, -0.145);
                radius = vec2(0.064, 0.145);
                slope = 0.08;
            } else if (muscleMask < 4.5) {
                center = vec2(0.0, 0.065);
                radius = vec2(0.17, 0.07);
                slope = 0.0;
            } else if (muscleMask < 5.5) {
                center = vec2(0.115, -0.55);
                radius = vec2(0.055, 0.14);
                slope = 0.0;
            } else {
                center = vec2(0.0, -0.045);
                radius = vec2(0.18, 0.075);
                slope = 0.0;
            }
            vec2 local = p - center;
            local.x += local.y * slope;
            vec2 q = abs(local / radius);
            float shape = pow(pow(q.x, 2.8) + pow(q.y, 2.8), 1.0 / 2.8);
            float contour = 1.0 - smoothstep(0.94, 1.02, shape);
            return contour * (muscleMask > 3.5 ? 1.0 : (1.0 - smoothstep(0.005, 0.035, point.z)));
        }
    ` + shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (muscleMask > 0.5) {
            diffuseColor.rgb = mix(neutralBodyColor, diffuseColor.rgb, muscleCoverage(bodyPoint));
        }`,
    );
}

type Part = { geometry: BufferGeometry; name: string };
type Props = {
    selected: MeasurementKey | null;
    onSelect: (key: MeasurementKey | null) => void;
    textColor: string;
};

async function loadModel() {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro включает GLB в сборку.
    const asset = await Asset.fromModule(require('../../../assets/images/body/body-model.glb')).downloadAsync();
    const uri = asset.localUri ?? asset.uri;
    const bytes = Platform.OS === 'web' ? await (await fetch(uri)).arrayBuffer() : await new File(uri).arrayBuffer();
    const { scene } = await new GLTFLoader().parseAsync(bytes, '');
    scene.updateMatrixWorld(true);
    const center = new Box3().setFromObject(scene).getCenter(new Vector3());
    const parts: Part[] = [];
    scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.applyMatrix4(object.matrixWorld).translate(-center.x, -center.y, -center.z);
        parts.push({ geometry: object.geometry, name: object.name });
        object.material.dispose();
    });
    return parts;
}

function createRotation() {
    // Передняя сторона этой GLB обращена вдоль отрицательной оси Z.
    let angle = Math.PI;
    let startAngle = angle;
    let invalidate: (() => void) | undefined;

    const pan = PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) => Math.abs(gesture.dx) > 7,
        onPanResponderGrant: () => { startAngle = angle; },
        onPanResponderMove: (_, gesture) => {
            angle = startAngle + gesture.dx * 0.012;
            invalidate?.();
        },
        onPanResponderTerminationRequest: () => false,
    });

    return {
        handlers: pan.panHandlers,
        getAngle: () => angle,
        subscribe(next: () => void) {
            invalidate = next;
            next();
            return () => { invalidate = undefined; };
        },
    };
}

export function BodyModel({ selected, onSelect, textColor }: Props) {
    const [parts, setParts] = useState<Part[]>([]);
    const [error, setError] = useState(false);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [rotation] = useState(createRotation);
    const camera = useMemo(() => ({
        position: [0, 0, 4] as [number, number, number],
        zoom: Math.min(size.height / 2.02, size.width / 1.05),
    }), [size.height, size.width]);

    useEffect(() => {
        let active = true;
        let loaded: Part[] = [];
        loadModel().then((result) => {
            loaded = result;
            if (active) setParts(result);
            else loaded.forEach(({ geometry }) => geometry.dispose());
        }).catch(() => { if (active) setError(true); });
        return () => {
            active = false;
            loaded.forEach(({ geometry }) => geometry.dispose());
        };
    }, []);

    return <View style={styles.model} {...rotation.handlers} onLayout={({ nativeEvent: { layout } }) => setSize(layout)}>
        {error ? <Text accessibilityRole="alert" style={{ color: textColor }}>Не удалось загрузить 3D-модель</Text>
            : !parts.length ? <ActivityIndicator accessibilityLabel="Загрузка модели" color={textColor} />
            : camera.zoom > 0 && <Canvas frameloop="demand" orthographic camera={camera} gl={{ antialias: false }} dpr={1}>
                <BodyScene parts={parts} rotation={rotation} selected={selected} onSelect={onSelect} />
            </Canvas>}
    </View>;
}

function BodyScene({ parts, rotation, selected, onSelect }: Omit<Props, 'textColor'> & {
    parts: Part[];
    rotation: ReturnType<typeof createRotation>;
}) {
    const model = useRef<Group>(null);
    const invalidate = useThree((state) => state.invalidate);
    useEffect(() => rotation.subscribe(invalidate), [invalidate, rotation]);
    useFrame(() => {
        if (model.current) model.current.rotation.y = rotation.getAngle();
    });
    const mask = selected ? muscleMasks[selected] ?? 0 : 0;
    return <>
        <ambientLight intensity={0.65} />
        <directionalLight position={[3, 4, 5]} intensity={1.1} />
        <directionalLight position={[-3, 1, -4]} intensity={0.5} />
        <group ref={model}>
            {parts.map(({ name, geometry }) => <mesh key={name} geometry={geometry} onClick={(event) => {
                event.stopPropagation();
                const key = zones[name];
                if (event.delta < 8 && key) onSelect(key);
            }}>
                <ZoneMaterial mask={mask} selected={mask > 0 || (!!selected && zones[name] === selected)} />
            </mesh>)}
        </group>
    </>;
}

function createMaskUniform() {
    const uniform = { value: 0 };
    return {
        configure: (shader: WebGLProgramParametersWithUniforms) => addMuscleMask(shader, uniform),
        update(mask: number, color: Color) {
            if (uniform.value === mask) return;
            uniform.value = mask;
            color.copy(neutralColor);
        },
    };
}

function ZoneMaterial({ selected, mask }: { selected: boolean; mask: number }) {
    const material = useRef<MeshLambertMaterial>(null);
    const invalidate = useThree((state) => state.invalidate);
    const [shader] = useState(createMaskUniform);
    const target = selected ? muscleColor : neutralColor;
    useEffect(() => { invalidate(); }, [invalidate, mask, target]);
    useFrame((_, delta) => {
        const color = material.current?.color;
        if (!color) return;
        if (selected || color.equals(neutralColor)) shader.update(mask, color);
        if (color.equals(target)) return;
        const distance = Math.abs(color.r - target.r) + Math.abs(color.g - target.g) + Math.abs(color.b - target.b);
        if (distance < 0.005) color.copy(target);
        else {
            color.lerp(target, 1 - Math.exp(-18 * Math.min(delta, 0.05)));
            invalidate();
        }
    });
    return <meshLambertMaterial ref={material} color="#a89e96" onBeforeCompile={shader.configure} />;
}

const styles = StyleSheet.create({
    model: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
});
