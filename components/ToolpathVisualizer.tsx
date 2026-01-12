
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts';
import type { ToolpathPoint } from '../types';
import { PlayIcon, PauseIcon, ResetIcon, MaximizeIcon, MinimizeIcon } from './IconComponents';

interface MultiToolpath {
    section1: ToolpathPoint[];
    section2: ToolpathPoint[];
    section3: ToolpathPoint[];
}

interface ToolpathVisualizerProps {
  toolpaths: MultiToolpath;
  cycleTimeSeconds: number;
}

const colors: Record<ToolpathPoint['type'], string> = {
    rapid: '#38bdf8', // blue-400
    feed: '#34d399', // green-400
    arc: '#fbbf24', // amber-400
    drill: '#f87171' // red-400
};

type VisibleTypes = Record<ToolpathPoint['type'], boolean>;

// Helper hook to calculate animation data for a single toolpath
const usePathAnimation = (toolpath: ToolpathPoint[], progress: number) => {
    const pathData = useMemo(() => {
        if (!toolpath || toolpath.length < 2) return { segments: [], totalLength: 0 };
        let totalLength = 0;
        const segments = toolpath.slice(1).map((point, index) => {
            const prevPoint = toolpath[index];
            const dx = point.x - prevPoint.x;
            const dz = point.z - prevPoint.z;
            const length = Math.sqrt(dx * dx + dz * dz);
            totalLength += length;
            return { ...point, segmentLength: length, cumulativeLength: totalLength };
        });
        return { segments, totalLength };
    }, [toolpath]);

    return useMemo(() => {
        if (!toolpath || toolpath.length < 2 || pathData.totalLength === 0) {
            return { visiblePath: toolpath, tracerPosition: toolpath[toolpath.length - 1] || null };
        }
        if (progress <= 0) {
            return { visiblePath: [toolpath[0]], tracerPosition: toolpath[0] };
        }
        if (progress >= 1) {
            return { visiblePath: toolpath, tracerPosition: toolpath[toolpath.length - 1] };
        }

        const currentPathLength = pathData.totalLength * progress;
        let segmentIndex = pathData.segments.findIndex(s => s.cumulativeLength >= currentPathLength);
        if (segmentIndex === -1) segmentIndex = pathData.segments.length -1;
        
        const activeSegment = pathData.segments[segmentIndex];
        const prevPoint = toolpath[segmentIndex];
        const visiblePathBase: ToolpathPoint[] = toolpath.slice(0, segmentIndex + 1);

        const lengthBeforeSegment = activeSegment.cumulativeLength - activeSegment.segmentLength;
        const lengthIntoSegment = currentPathLength - lengthBeforeSegment;
        const ratio = activeSegment.segmentLength > 0 ? lengthIntoSegment / activeSegment.segmentLength : 1;
        
        const tracerX = prevPoint.x + (activeSegment.x - prevPoint.x) * ratio;
        const tracerZ = prevPoint.z + (activeSegment.z - prevPoint.z) * ratio;
        const tracer: ToolpathPoint = { x: tracerX, z: tracerZ, type: activeSegment.type };
        
        visiblePathBase.push(tracer);

        return { visiblePath: visiblePathBase, tracerPosition: tracer };
    }, [progress, toolpath, pathData]);
};

// Sub-component to render a single toolpath chart
const SinglePathChart: React.FC<{
    toolpath: ToolpathPoint[],
    visiblePath: ToolpathPoint[],
    tracerPosition: ToolpathPoint | null,
    title: string,
    isZReversed?: boolean,
    visibleTypes: VisibleTypes,
    isMaximized?: boolean,
    isHidden?: boolean,
    onToggleMaximize?: () => void
}> = ({ toolpath, visiblePath, tracerPosition, title, isZReversed = false, visibleTypes, isMaximized = false, isHidden = false, onToggleMaximize }) => {
    
    const lineSegments = useMemo(() => {
        if (!visiblePath || visiblePath.length < 2) return [];
        const segments: { type: ToolpathPoint['type']; data: ToolpathPoint[] }[] = [];
        let currentSegmentData = [visiblePath[0]];
        
        for (let i = 1; i < visiblePath.length; i++) {
            const point = visiblePath[i];
            const prevPoint = visiblePath[i-1];
            const currentType = point.type;
            
            if (i > 1 && prevPoint.type !== currentType) {
                 if (currentSegmentData.length > 1) {
                    segments.push({ type: prevPoint.type, data: currentSegmentData });
                 }
                 currentSegmentData = [prevPoint, point];
            } else {
                currentSegmentData.push(point);
            }
        }
        if (currentSegmentData.length > 1) {
            segments.push({ type: currentSegmentData[currentSegmentData.length-1].type, data: currentSegmentData });
        }
        return segments;
    }, [visiblePath]);

    if (isHidden) return null;

    const hasData = toolpath.length > 1;

    if (!hasData) {
        return (
            <div className={`flex-1 flex flex-col items-center justify-center p-2 min-h-[200px] border border-dashed border-gray-600 rounded-lg ${isMaximized ? 'w-full h-full' : ''}`}>
                <h4 className="text-md font-semibold text-gray-300 mb-1">{title}</h4>
                <p className="text-sm text-gray-500">No operations in this section.</p>
            </div>
        )
    }

    return (
        <div className={`flex flex-col ${isMaximized ? 'w-full h-full' : 'flex-1 min-h-[200px]'} transition-all duration-300 ease-in-out bg-gray-800/50 rounded-lg border border-gray-700/50`}>
            <div className="flex items-center justify-between px-3 py-2 bg-gray-700/30 rounded-t-lg">
                <h4 className="text-md font-semibold text-white pl-2">{title}</h4>
                {onToggleMaximize && (
                    <button 
                        onClick={onToggleMaximize}
                        className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-600 rounded-md transition-colors"
                        title={isMaximized ? "Minimize" : "Maximize"}
                    >
                        {isMaximized ? <MinimizeIcon className="w-4 h-4" /> : <MaximizeIcon className="w-4 h-4" />}
                    </button>
                )}
            </div>
            <div className="flex-grow relative p-2">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={toolpath} margin={{ top: 5, right: 20, left: -10, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#4a5568" />
                        <XAxis dataKey="z" type="number" domain={['dataMin - 0.1', 'dataMax + 0.1']} stroke="#a0aec0" label={{ value: 'Z-Axis', position: 'insideBottom', offset: -15, fill: '#a0aec0' }} allowDataOverflow={true} reversed={isZReversed}/>
                        <YAxis dataKey="x" type="number" domain={['dataMin - 0.1', 'dataMax + 0.1']} stroke="#a0aec0" label={{ value: 'X-Axis', angle: -90, position: 'insideLeft', offset: 10, fill: '#a0aec0' }} allowDataOverflow={true} />
                        <Tooltip contentStyle={{ backgroundColor: '#1a202c', border: '1px solid #4a5568' }} labelStyle={{ color: '#e2e8f0' }} formatter={(value, name) => [value, name.toString().toUpperCase()]} />
                        {lineSegments
                            .filter(segment => visibleTypes[segment.type])
                            .map((segment, index) => (
                                <Line key={index} data={segment.data} type="linear" dataKey="x" stroke={colors[segment.type]} strokeWidth={2} dot={false} isAnimationActive={false} />
                        ))}
                         {tracerPosition && (
                            <ReferenceDot x={tracerPosition.z} y={tracerPosition.x} r={4} fill="#facc15" stroke="#1f2937" isFront={true} />
                        )}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}


export const ToolpathVisualizer: React.FC<ToolpathVisualizerProps> = ({ toolpaths, cycleTimeSeconds }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0); // 0 to 1
    const [speed, setSpeed] = useState(1.0);
    const [visibleTypes, setVisibleTypes] = useState<VisibleTypes>({
        rapid: true, feed: true, arc: true, drill: true
    });
    const [maximizedSection, setMaximizedSection] = useState<'section1' | 'section2' | 'section3' | null>(null);
    
    const animationFrameIdRef = useRef<number | undefined>(undefined);
    const lastTimeRef = useRef<number | undefined>(undefined);

    const isAnimatable = useMemo(() => 
        (toolpaths.section1.length > 1 || toolpaths.section2.length > 1 || toolpaths.section3.length > 1) && cycleTimeSeconds > 0, 
        [toolpaths, cycleTimeSeconds]
    );

    const s1Anim = usePathAnimation(toolpaths.section1, progress);
    const s2Anim = usePathAnimation(toolpaths.section2, progress);
    const s3Anim = usePathAnimation(toolpaths.section3, progress);

    useEffect(() => {
        setProgress(0);
        setIsPlaying(false);
    }, [toolpaths, cycleTimeSeconds]);

    useEffect(() => {
        if (!isPlaying || !isAnimatable) {
            if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
            return;
        }
        const animate = (currentTime: number) => {
            if (lastTimeRef.current === undefined) lastTimeRef.current = currentTime;
            const deltaTime = (currentTime - lastTimeRef.current) / 1000;
            lastTimeRef.current = currentTime;
            if (deltaTime > 0) {
                const progressIncrement = (deltaTime / cycleTimeSeconds) * speed;
                setProgress(prev => Math.min(1, prev + progressIncrement));
            }
            animationFrameIdRef.current = requestAnimationFrame(animate);
        };
        lastTimeRef.current = undefined;
        animationFrameIdRef.current = requestAnimationFrame(animate);
        return () => {
            if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
        };
    }, [isPlaying, isAnimatable, cycleTimeSeconds, speed]);

    useEffect(() => {
        if (progress >= 1) setIsPlaying(false);
    }, [progress]);
    
    const handlePlayPause = () => {
        if (!isAnimatable) return;
        if (progress >= 1) {
            setProgress(0);
            setIsPlaying(true);
        } else {
            setIsPlaying(!isPlaying);
        }
    };

    const handleReset = () => {
        if (!isAnimatable) return;
        setIsPlaying(false);
        setProgress(0);
    };

    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!isAnimatable) return;
        setIsPlaying(false);
        setProgress(parseFloat(e.target.value));
    };

    const toggleVisibleType = (type: ToolpathPoint['type']) => {
        setVisibleTypes(prev => ({ ...prev, [type]: !prev[type] }));
    };

    const toggleMaximize = (section: 'section1' | 'section2' | 'section3') => {
        setMaximizedSection(prev => prev === section ? null : section);
    };

  return (
    <div className="w-full h-full p-4 flex flex-col">
      <div className="flex justify-between items-center mb-2">
        <div className="w-8"></div> 
        <h3 className="text-lg font-semibold text-white text-center">Synchronized Toolpaths</h3>
        <div className="w-8 flex justify-end">
            {maximizedSection && (
                <button onClick={() => setMaximizedSection(null)} className="text-xs text-gray-400 hover:text-white underline">
                    Reset View
                </button>
            )}
        </div>
      </div>

      <div className="flex-grow flex flex-col xl:flex-row gap-4 overflow-hidden">
        <SinglePathChart 
            toolpath={toolpaths.section1} 
            {...s1Anim} 
            title="$1 Front Work" 
            visibleTypes={visibleTypes} 
            isMaximized={maximizedSection === 'section1'}
            isHidden={maximizedSection !== null && maximizedSection !== 'section1'}
            onToggleMaximize={() => toggleMaximize('section1')}
        />
        <SinglePathChart 
            toolpath={toolpaths.section2} 
            {...s2Anim} 
            title="$2 Middle Work" 
            visibleTypes={visibleTypes} 
            isMaximized={maximizedSection === 'section2'}
            isHidden={maximizedSection !== null && maximizedSection !== 'section2'}
            onToggleMaximize={() => toggleMaximize('section2')}
        />
        <SinglePathChart 
            toolpath={toolpaths.section3} 
            {...s3Anim} 
            title="$3 Back Work" 
            isZReversed={true} 
            visibleTypes={visibleTypes} 
            isMaximized={maximizedSection === 'section3'}
            isHidden={maximizedSection !== null && maximizedSection !== 'section3'}
            onToggleMaximize={() => toggleMaximize('section3')}
        />
      </div>
       <div className="pt-4 mt-4 border-t border-gray-700 space-y-3 flex-shrink-0">
            <div className="flex justify-center items-center gap-x-4 gap-y-2 flex-wrap">
                {Object.entries(colors).map(([type, color]) => (
                    <button 
                        key={type}
                        onClick={() => toggleVisibleType(type as ToolpathPoint['type'])}
                        className={`flex items-center px-2 py-1 rounded-md text-xs transition-all duration-200 ${visibleTypes[type as ToolpathPoint['type']] ? 'bg-gray-700/80' : 'bg-gray-800 opacity-50'}`}
                    >
                        <div style={{ backgroundColor: color }} className="w-3 h-3 rounded-sm mr-2 border border-black/20"></div>
                        <span className="capitalize font-medium">{type}</span>
                    </button>
                ))}
            </div>
            <div className="flex items-center space-x-4">
                <button 
                    onClick={handlePlayPause} 
                    disabled={!isAnimatable}
                    className="p-2 rounded-full bg-gray-700 hover:bg-cyan-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label={isPlaying ? "Pause animation" : "Play animation"}
                >
                    {isPlaying ? <PauseIcon className="w-5 h-5 text-white" /> : <PlayIcon className="w-5 h-5 text-white" />}
                </button>
                <button 
                    onClick={handleReset} 
                    disabled={!isAnimatable}
                    className="p-2 rounded-full bg-gray-700 hover:bg-cyan-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    aria-label="Reset animation"
                >
                    <ResetIcon className="w-5 h-5 text-white" />
                </button>
                <div className="flex items-center space-x-1 bg-gray-700 rounded-full p-1 text-xs">
                    {[0.5, 1, 2].map(s => (
                        <button 
                            key={s}
                            onClick={() => setSpeed(s)}
                            disabled={!isAnimatable}
                            className={`px-2 py-0.5 rounded-full transition-colors disabled:opacity-50 ${speed === s ? 'bg-cyan-600 text-white font-semibold' : 'hover:bg-gray-600'}`}
                        >
                            {s}x
                        </button>
                    ))}
                </div>
                <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.001"
                    value={progress}
                    onChange={handleSliderChange}
                    disabled={!isAnimatable}
                    className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer disabled:cursor-not-allowed range-thumb"
                    style={{'--thumb-color': '#0891b2'} as React.CSSProperties}
                    aria-label="Animation progress"
                />
                <div className="text-sm font-mono w-24 text-right">
                    {(progress * cycleTimeSeconds).toFixed(2)}s / {cycleTimeSeconds.toFixed(2)}s
                </div>
            </div>
      </div>
    </div>
  );
};
