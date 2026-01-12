import React, { useState, useEffect, useRef, useMemo, forwardRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, PerspectiveCamera, Trail, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { ToolpathPoint } from '../types';
import { PlayIcon, PauseIcon, ResetIcon, CubeIcon, MaximizeIcon, MinimizeIcon } from './IconComponents';

// Global augmentation for Three.js elements in JSX to fix TS errors
declare global {
    namespace JSX {
        interface IntrinsicElements {
            mesh: any; boxGeometry: any; meshStandardMaterial: any; cylinderGeometry: any; group: any; ambientLight: any; pointLight: any; primitive: any; color: any; instancedMesh: any; coneGeometry: any;
            [elemName: string]: any;
        }
    }
}

interface MultiToolpath {
    section1: ToolpathPoint[];
    section2: ToolpathPoint[];
    section3: ToolpathPoint[];
}

interface SimulationPanelProps {
    toolpaths: MultiToolpath;
    cycleTimeSeconds: number;
}

// --- 1. MACHINE COMPONENT MODELS ---

const MachineBed = () => {
    return (
        <group rotation={[0, 0, 0]} position={[0, -2, 0]}>
            <Grid infiniteGrid sectionColor="#404040" cellColor="#202020" cellSize={1} sectionSize={5} fadeDistance={30} />
        </group>
    );
};

const GuideBushing = () => {
    return (
        <group position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh rotation={[0, 0, 0]}>
                <cylinderGeometry args={[1.2, 1.2, 0.5, 32]} />
                <meshStandardMaterial color="#444" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.5, 0]}>
                <boxGeometry args={[3, 0.5, 3]} />
                <meshStandardMaterial color="#333" />
            </mesh>
        </group>
    );
};

// --- 2. DYNAMIC STOCK (MATERIAL REMOVAL) ---

const STOCK_LENGTH = 4; // World units (approx 4 inches or 100mm)
const STOCK_SLICES = 200; // Resolution of the bar
const SLICE_THICKNESS = STOCK_LENGTH / STOCK_SLICES;

const DynamicStock = ({ toolPositionX, toolPositionZ }: { toolPositionX: number, toolPositionZ: number }) => {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    const [scales] = useState(() => new Float32Array(STOCK_SLICES).fill(1)); // 1.0 = Full Diameter

    // Initialize the stack of discs
    useEffect(() => {
        if (meshRef.current) {
            const tempObject = new THREE.Object3D();
            for (let i = 0; i < STOCK_SLICES; i++) {
                const zPos = i * SLICE_THICKNESS;
                tempObject.position.set(zPos + (SLICE_THICKNESS / 2), 0, 0);
                tempObject.rotation.z = Math.PI / 2;
                tempObject.updateMatrix();
                meshRef.current.setMatrixAt(i, tempObject.matrix);
            }
            meshRef.current.instanceMatrix.needsUpdate = true;
        }
    }, []);

    useFrame(() => {
        if (!meshRef.current) return;

        // MATERIAL REMOVAL LOGIC
        if (toolPositionX > 0) {
            const sliceIndex = Math.floor(toolPositionZ / SLICE_THICKNESS);

            // Safety bounds
            if (sliceIndex >= 0 && sliceIndex < STOCK_SLICES) {
                const currentScale = scales[sliceIndex];
                const cutDiameter = Math.max(0.01, toolPositionX);

                if (cutDiameter < currentScale) {
                    scales[sliceIndex] = cutDiameter;

                    const tempObject = new THREE.Object3D();
                    const zPos = sliceIndex * SLICE_THICKNESS;

                    tempObject.position.set(zPos + (SLICE_THICKNESS / 2), 0, 0);
                    tempObject.rotation.z = Math.PI / 2;
                    tempObject.scale.set(cutDiameter, 1, cutDiameter);
                    tempObject.updateMatrix();

                    meshRef.current.setMatrixAt(sliceIndex, tempObject.matrix);
                    meshRef.current.instanceMatrix.needsUpdate = true;
                }
            }
        }
    });

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, STOCK_SLICES]}>
            <cylinderGeometry args={[0.5, 0.5, SLICE_THICKNESS, 32]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.2} />
        </instancedMesh>
    );
};

// --- 3. TOOL MODELS ---

const GangTool = forwardRef(({ color }: { color: string }, ref: any) => (
    <group ref={ref}>
        <mesh position={[0, -0.5, 0.8]}>
            <boxGeometry args={[1.0, 2.0, 0.5]} />
            <meshStandardMaterial color={color} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
            <boxGeometry args={[0.4, 0.4, 0.8]} />
            <meshStandardMaterial color="#555" />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.15, 0.05, 0.15]} />
            <meshStandardMaterial color="yellow" emissive="yellow" emissiveIntensity={0.8} />
        </mesh>
    </group>
));

const TurretTool = forwardRef(({ color }: { color: string }, ref: any) => (
    <group ref={ref} rotation={[0, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 1.5, 0]}>
            <cylinderGeometry args={[1.0, 1.0, 0.5, 12]} />
            <meshStandardMaterial color={color} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 1.6, 8]} />
            <meshStandardMaterial color="#555" />
        </mesh>
        <mesh position={[0, 0, 0]}>
            <coneGeometry args={[0.05, 0.2, 4]} />
            <meshStandardMaterial color="yellow" />
        </mesh>
    </group>
));

const SubSpindle = forwardRef(({ color }: { color: string }, ref: any) => (
    <group ref={ref}>
        <mesh rotation={[0, 0, Math.PI / 2]} position={[0.8, 0, 0]}>
            <cylinderGeometry args={[1.0, 1.0, 1.5, 32]} />
            <meshStandardMaterial color={color} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.7, 0.7, 0.2, 6]} />
            <meshStandardMaterial color="#333" />
        </mesh>
    </group>
));

// --- 4. SIMULATION LOGIC ---

const getPointAtProgress = (path: ToolpathPoint[], progress: number) => {
    if (!path || path.length === 0) return { x: 2, z: 0 };
    let totalLen = 0;
    const segments = [];
    for (let i = 1; i < path.length; i++) {
        const prev = path[i - 1];
        const curr = path[i];
        const len = Math.sqrt(Math.pow(curr.x - prev.x, 2) + Math.pow(curr.z - prev.z, 2));
        segments.push({ len, p1: prev, p2: curr });
        totalLen += len;
    }
    if (totalLen === 0) return { x: path[0].x, z: path[0].z };
    const currentDist = totalLen * progress;
    let accum = 0;
    for (const seg of segments) {
        if (accum + seg.len >= currentDist) {
            const segProgress = seg.len === 0 ? 0 : (currentDist - accum) / seg.len;
            const x = seg.p1.x + (seg.p2.x - seg.p1.x) * segProgress;
            const z = seg.p1.z + (seg.p2.z - seg.p1.z) * segProgress;
            return { x, z };
        }
        accum += seg.len;
    }
    const last = path[path.length - 1];
    return { x: last.x, z: last.z };
};

const SceneController = ({
    toolpaths,
    cycleTimeSeconds,
    isPlaying,
    onProgressUpdate,
    manualProgress,
    setManualProgress,
    setTool1Pos
}: any) => {
    const s1Ref = useRef<any>(null);
    const s2Ref = useRef<any>(null);
    const s3Ref = useRef<any>(null);
    const progressRef = useRef(0);

    useEffect(() => {
        if (manualProgress !== null) {
            progressRef.current = manualProgress;
            updatePositions(manualProgress);
        }
    }, [manualProgress]);

    const updatePositions = (prog: number) => {
        const p1 = getPointAtProgress(toolpaths.section1, prog);
        const len1 = Math.abs(p1.z);
        const rad1 = p1.x / 2;
        if (s1Ref.current) {
            s1Ref.current.position.set(len1, rad1, 0);
        }
        setTool1Pos({ x: p1.x, z: len1 });

        const p2 = getPointAtProgress(toolpaths.section2, prog);
        const len2 = Math.abs(p2.z);
        const rad2 = p2.x / 2;
        if (s2Ref.current) {
            s2Ref.current.position.set(len2, rad2, 0);
        }

        const p3 = getPointAtProgress(toolpaths.section3, prog);
        if (s3Ref.current) {
            s3Ref.current.position.set(Math.abs(p3.z) + 3.0, 0, 0);
        }
        onProgressUpdate(prog);
    };

    useFrame((state, delta) => {
        if (!isPlaying) return;
        const increment = delta / (cycleTimeSeconds || 10);
        let newProgress = progressRef.current + increment;
        if (newProgress >= 1) {
            newProgress = 1;
            setManualProgress(1);
        }
        progressRef.current = newProgress;
        updatePositions(newProgress);
    });

    return (
        <>
            <group rotation={[0, 0, 0]}>
                <GangTool ref={s1Ref} color="#06b6d4" />
            </group>
            <TurretTool ref={s2Ref} color="#f97316" />
            <SubSpindle ref={s3Ref} color="#22c55e" />
        </>
    );
};

export const SimulationPanel: React.FC<SimulationPanelProps> = ({ toolpaths, cycleTimeSeconds }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [manualProgress, setManualProgress] = useState<number | null>(null);
    const [t1Pos, setT1Pos] = useState({ x: 10, z: 0 });
    const [isFullscreen, setIsFullscreen] = useState(false);

    const handlePlayPause = () => {
        if (progress >= 1) {
            setManualProgress(0);
            setIsPlaying(true);
        } else {
            setIsPlaying(!isPlaying);
            setManualProgress(null);
        }
    };

    const handleReset = () => {
        setIsPlaying(false);
        setManualProgress(0);
        setProgress(0);
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        setIsPlaying(false);
        const val = parseFloat(e.target.value);
        setManualProgress(val);
        setProgress(val);
    };

    // Classes for fullscreen mode
    const containerClasses = isFullscreen
        ? "fixed inset-0 z-50 bg-gray-900 w-screen h-screen flex flex-col"
        : "w-full h-full bg-gray-900 relative rounded-lg overflow-hidden border border-gray-700 flex flex-col";

    return (
        <div className={containerClasses}>
            <div className="absolute top-4 left-4 z-10 bg-gray-800/90 p-3 rounded text-white text-xs shadow-lg border border-gray-700 pointer-events-none">
                <p className="font-bold text-cyan-400 mb-1 text-sm">3D Live Simulation (Phase 2)</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-yellow-500 rounded-full border border-white/20"></div> Stock ($1 Cut)</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-cyan-500 rounded-sm"></div> $1 Gang</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-orange-500 rounded-sm"></div> $2 Turret</div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 bg-green-500 rounded-sm"></div> $3 Sub</div>
                </div>
            </div>

            <div className="absolute top-4 right-4 z-10">
                <button
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    className="p-2 bg-gray-800/90 rounded text-white hover:bg-gray-700 border border-gray-600 shadow-lg transition-colors pointer-events-auto"
                    title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                >
                    {isFullscreen ? <MinimizeIcon className="w-5 h-5" /> : <MaximizeIcon className="w-5 h-5" />}
                </button>
            </div>

            <div className="flex-grow">
                <Canvas shadows camera={{ position: [2, 3, 5], fov: 45 }}>
                    <color attach="background" args={['#111827']} />
                    <ambientLight intensity={0.6} />
                    <pointLight position={[5, 10, 5]} intensity={1} castShadow />
                    <pointLight position={[-5, 2, 5]} intensity={0.5} />

                    <MachineBed />
                    <GuideBushing />
                    <DynamicStock toolPositionX={t1Pos.x} toolPositionZ={t1Pos.z} />

                    <SceneController
                        toolpaths={toolpaths}
                        cycleTimeSeconds={cycleTimeSeconds}
                        isPlaying={isPlaying}
                        onProgressUpdate={(val: number) => setProgress(val)}
                        manualProgress={manualProgress}
                        setManualProgress={(val: number | null) => {
                            if (val !== null) setIsPlaying(false);
                            setManualProgress(val);
                        }}
                        setTool1Pos={setT1Pos}
                    />

                    <OrbitControls makeDefault target={[1, 0, 0]} />
                </Canvas>
            </div>

            {/* Controls Bar */}
            <div className="bg-gray-800 p-3 border-t border-gray-700 flex items-center space-x-4 z-20">
                <button onClick={handlePlayPause} className="p-2 rounded-full bg-gray-700 hover:bg-cyan-600 transition-colors text-white">
                    {isPlaying ? <PauseIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5" />}
                </button>
                <button onClick={handleReset} className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors text-white">
                    <ResetIcon className="w-5 h-5" />
                </button>
                <input
                    type="range" min="0" max="1" step="0.001"
                    value={progress} onChange={handleSeek}
                    className="flex-grow h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer range-thumb"
                />
                <span className="text-xs font-mono text-cyan-400 w-16 text-right">
                    {(progress * 100).toFixed(0)}%
                </span>
            </div>
        </div>
    );
};