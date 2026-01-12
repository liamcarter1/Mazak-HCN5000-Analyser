export interface CncCode {
    label: string;
    documentation: string;
    insertText: string;
}
export interface ValidationError {
    line: number;
    message: string;
    severity: 'error' | 'warning' | 'info';
    suggestion?: string;
}
export interface CollisionWarning {
    lines: number[];
    components: string[];
    message: string;
}
export interface ToolpathPoint {
    x: number;
    y: number;
    z: number;
    a?: number;
    c?: number;
    type: 'rapid' | 'feed' | 'arc' | 'drill' | 'helical';
}
export interface OptimizationSuggestion {
    title: string;
    description: string;
    originalCode: string;
    suggestedCode: string;
    severity: 'high' | 'medium' | 'low';
    cycleTimeImpact?: string;
}
export interface CycleTimeBreakdown {
    rapid: number;
    feed: number;
    arc: number;
    drill: number;
    toolChange: number;
    palletChange: number;
    other: number;
}
export interface AnalysisResult {
    isValid: boolean;
    validationErrors: ValidationError[];
    collisionWarnings: CollisionWarning[];
    cycleTimeSeconds: number;
    cycleTimeBreakdown: CycleTimeBreakdown;
    toolpaths: {
        main: ToolpathPoint[];
    };
    workCoordinates: string[];
    toolsUsed: number[];
    summary: string;
    optimizationSuggestions: OptimizationSuggestion[];
}
export interface ChatMessage {
    role: 'user' | 'model';
    content: string;
}
export interface CNCEditorRef {
    insertText: (text: string) => void;
    getSelectedText: () => string;
    triggerFind: () => void;
}
export interface GeneratedCode {
    gcode: string;
    explanation: string;
}
export interface CustomTemplate {
    name: string;
    code: string;
}
export interface Subprogram {
    id: string;
    programNumber: string;
    name: string;
    code: string;
}
export interface KnowledgeBaseFile {
    name: string;
    content: string;
}
export interface BlueprintAnalysisResult {
    features: string[];
    strategy: string[];
    gcode: string;
    fileName?: string;
}
export interface EditorState {
    code: string;
    fileName: string;
}
export interface PersistedState {
    editorState: EditorState;
    customTemplates: CustomTemplate[];
    subprograms: Subprogram[];
    knowledgeBaseFiles: KnowledgeBaseFile[];
    blueprintData: BlueprintAnalysisResult | null;
    theme: 'light' | 'dark';
}
// 3D MODEL ANALYSIS TYPES
export type AnalysisMode = 'cloud-ai' | 'local-private';
export interface ModelAnalysisPreferences {
    mode: AnalysisMode;
    outputFormat: 'mazatrol' | 'gcode';
    material: string;
    priority: 'speed' | 'finish' | 'balanced';
    stockSize?: {
        x: number;
        y: number;
        z: number;
    };
}
export interface ModelAnalysisResult {
    features: string[];
    strategy: string[];
    program: string;
    estimatedTime: number;
    toolsRequired: string[];
    workCoordinates: string;
    warnings: string[];
    fileName?: string;
    analysisMode: AnalysisMode;
}
export interface MaterialData {
    roughing: {
        speed: number;
        feed: number;
    };
    finishing: {
        speed: number;
        feed: number;
    };
    description?: string;
}
export const MATERIALS: Record<string, MaterialData> = {
    'Aluminum 6061': {
        roughing: { speed: 3000, feed: 1200 },
        finishing: { speed: 4000, feed: 800 },
        description: 'General purpose aluminum alloy'
    },
    'Aluminum 7075': {
        roughing: { speed: 2800, feed: 1100 },
        finishing: { speed: 3500, feed: 750 },
        description: 'High strength aluminum'
    },
    'Mild Steel': {
        roughing: { speed: 1200, feed: 400 },
        finishing: { speed: 1500, feed: 300 },
        description: 'Low carbon steel'
    },
    'Stainless 304': {
        roughing: { speed: 800, feed: 300 },
        finishing: { speed: 1000, feed: 200 },
        description: 'Austenitic stainless steel'
    },
    'Tool Steel (Hardened)': {
        roughing: { speed: 400, feed: 150 },
        finishing: { speed: 500, feed: 100 },
        description: 'Hardened tool steel (45-55 HRC)'
    },
    'Grey Cast Iron (GG25)': {
        roughing: { speed: 1500, feed: 500 },
        finishing: { speed: 2000, feed: 350 },
        description: 'Standard grey cast iron'
    },
    'Grey Cast Iron (GG500)': {
        roughing: { speed: 1200, feed: 400 },
        finishing: { speed: 1600, feed: 300 },
        description: 'High strength grey cast iron'
    },
    'Ductile Iron (SG Iron)': {
        roughing: { speed: 1200, feed: 400 },
        finishing: { speed: 1600, feed: 300 },
        description: 'Spheroidal graphite iron'
    },
    'Compacted Graphite Iron (CG Iron)': {
        roughing: { speed: 800, feed: 300 },
        finishing: { speed: 1000, feed: 250 },
        description: 'CGI - intermediate properties'
    },
    'Titanium Ti-6Al-4V': {
        roughing: { speed: 400, feed: 150 },
        finishing: { speed: 500, feed: 100 },
        description: 'Grade 5 titanium alloy'
    },
    'Brass': {
        roughing: { speed: 3500, feed: 1400 },
        finishing: { speed: 4500, feed: 1000 },
        description: 'Free-cutting brass'
    },
    'Bronze': {
        roughing: { speed: 2500, feed: 1000 },
        finishing: { speed: 3000, feed: 700 },
        description: 'Phosphor bronze'
    },
    'Acetal (Delrin)': {
        roughing: { speed: 4000, feed: 1500 },
        finishing: { speed: 5000, feed: 1200 },
        description: 'Engineering plastic'
    },
    'PEEK': {
        roughing: { speed: 3000, feed: 1000 },
        finishing: { speed: 3500, feed: 800 },
        description: 'High performance thermoplastic'
    }
};
export const getMaterialList = (): string[] => {
    return Object.keys(MATERIALS);
};
export const getMaterialData = (materialName: string): MaterialData | undefined => {
    return MATERIALS[materialName];
};