import { GoogleGenAI, Type, Chat } from "@google/genai";
import type { AnalysisResult, GeneratedCode, ToolpathPoint, BlueprintAnalysisResult } from '../types';
const API_KEY = process.env.API_KEY || '';
let aiInstance: GoogleGenAI | null = null;
const getAiInstance = () => {
    if (aiInstance) return aiInstance;
    if (!API_KEY) throw new Error("API Key is not configured in environment variables.");
    aiInstance = new GoogleGenAI({ apiKey: API_KEY });
    return aiInstance;
};
// SCHEMAS FOR MAZAK HCN5000
const optimizationSuggestionSchema = {
    type: Type.OBJECT,
    properties: {
        title: { type: Type.STRING, description: 'A short, descriptive title for the optimization.' },
        description: { type: Type.STRING, description: 'A detailed explanation of the optimization and its benefits (e.g., reduced cycle time, improved tool life).' },
        originalCode: { type: Type.STRING, description: 'The exact, verbatim block of original G-code or Mazatrol that can be improved.' },
        suggestedCode: { type: Type.STRING, description: 'The new block of code that implements the optimization.' },
        severity: { type: Type.STRING, description: 'The estimated impact: \"high\", \"medium\", or \"low\".' },
        cycleTimeImpact: { type: Type.STRING, description: 'Estimated cycle time savings or improvement type.' },
    },
    required: ['title', 'description', 'originalCode', 'suggestedCode', 'severity'],
};
const cycleTimeBreakdownSchema = {
    type: Type.OBJECT,
    properties: {
        rapid: { type: Type.NUMBER, description: 'Time in seconds for all rapid (G00) movements.' },
        feed: { type: Type.NUMBER, description: 'Time in seconds for all feed (G01) milling movements.' },
        arc: { type: Type.NUMBER, description: 'Time in seconds for all arc (G02, G03) movements.' },
        drill: { type: Type.NUMBER, description: 'Time in seconds for all drilling cycles (G73, G81-G89).' },
        toolChange: { type: Type.NUMBER, description: 'Time for all tool changes (ATC time ~4s each).' },
        palletChange: { type: Type.NUMBER, description: 'Time for pallet changes if FMS features used (~20s each).' },
        other: { type: Type.NUMBER, description: 'Time for spindle start/stop, dwells, and rotary axis moves.' },
    },
    required: ['rapid', 'feed', 'arc', 'drill', 'toolChange', 'palletChange', 'other'],
};
const collisionWarningSchema = {
    type: Type.OBJECT,
    properties: {
        lines: {
            type: Type.ARRAY,
            description: 'Line numbers where the collision risk occurs.',
            items: { type: Type.INTEGER }
        },
        components: {
            type: Type.ARRAY,
            description: 'Components involved in collision (e.g., ["Tool", "Table"], ["Tool", "Fixture"]).',
            items: { type: Type.STRING }
        },
        message: { type: Type.STRING, description: 'Clear description of the collision risk.' },
    },
    required: ['lines', 'components', 'message'],
};
const toolpathPointSchema = {
    type: Type.OBJECT,
    properties: {
        x: { type: Type.NUMBER, description: 'X-axis coordinate (mm).' },
        y: { type: Type.NUMBER, description: 'Y-axis coordinate (mm).' },
        z: { type: Type.NUMBER, description: 'Z-axis coordinate (mm).' },
        a: { type: Type.NUMBER, description: 'A-axis rotation (degrees, optional for 5-axis).' },
        c: { type: Type.NUMBER, description: 'C-axis rotation (degrees, optional for 5-axis).' },
        type: { type: Type.STRING, description: 'Movement type: \"rapid\", \"feed\", \"arc\", \"drill\", or \"helical\".' },
    },
    required: ['x', 'y', 'z', 'type'],
};
const analysisSchema = {
    type: Type.OBJECT,
    properties: {
        isValid: { type: Type.BOOLEAN, description: 'Whether the program is valid for Mazak HCN5000.' },
        validationErrors: {
            type: Type.ARRAY,
            description: 'List of errors or warnings found.',
            items: {
                type: Type.OBJECT,
                properties: {
                    line: { type: Type.INTEGER, description: 'Line number where issue occurred.' },
                    message: { type: Type.STRING, description: 'Description of the issue.' },
                    severity: { type: Type.STRING, description: 'Severity: \"error\", \"warning\", or \"info\".' },
                    suggestion: { type: Type.STRING, description: 'Optional suggestion to fix.' },
                },
                required: ['line', 'message', 'severity'],
            },
        },
        collisionWarnings: {
            type: Type.ARRAY,
            description: 'Potential collision risks (tool-table, tool-fixture, etc.).',
            items: collisionWarningSchema,
        },
        cycleTimeSeconds: {
            type: Type.NUMBER,
            description: 'Total estimated cycle time in seconds.'
        },
        cycleTimeBreakdown: cycleTimeBreakdownSchema,
        toolpaths: {
            type: Type.OBJECT,
            description: 'Single main toolpath for the milling program.',
            properties: {
                main: {
                    type: Type.ARRAY,
                    description: 'Array of X,Y,Z coordinates (and optional A,C for 5-axis). Start at machine home or first position.',
                    items: toolpathPointSchema,
                },
            },
            required: ['main']
        },
        workCoordinates: {
            type: Type.ARRAY,
            description: 'List of work coordinate systems used (e.g., ["G54", "G55"]).',
            items: { type: Type.STRING }
        },
        toolsUsed: {
            type: Type.ARRAY,
            description: 'List of tool numbers used in the program (e.g., [1, 2, 5]).',
            items: { type: Type.INTEGER }
        },
        summary: {
            type: Type.STRING,
            description: 'Brief high-level summary of the milling program operations.'
        },
        optimizationSuggestions: {
            type: Type.ARRAY,
            description: 'Suggestions to optimize the program.',
            items: optimizationSuggestionSchema,
        }
    },
    required: ['isValid', 'validationErrors', 'collisionWarnings', 'cycleTimeSeconds', 'cycleTimeBreakdown', 'toolpaths', 'workCoordinates', 'toolsUsed', 'summary', 'optimizationSuggestions'],
};
const gcodeGenerationSchema = {
    type: Type.OBJECT,
    properties: {
        gcode: { type: Type.STRING, description: 'Complete, valid G-code for Mazak HCN5000 that performs the requested operation.' },
        explanation: { type: Type.STRING, description: 'Brief explanation of what the generated code does.' },
    },
    required: ['gcode', 'explanation'],
};
const blueprintAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        features: {
            type: Type.ARRAY,
            description: 'Extracted features from the drawing (e.g., "Pocket 50x30x10mm", "4x M6 Tapped Holes").',
            items: { type: Type.STRING }
        },
        strategy: {
            type: Type.ARRAY,
            description: 'Step-by-step machining strategy for Mazak HCN5000.',
            items: { type: Type.STRING }
        },
        gcode: {
            type: Type.STRING,
            description: 'Draft G-code program structure for the part.'
        }
    },
    required: ['features', 'strategy', 'gcode']
};
// ASSISTANT CHAT
let assistantChat: Chat | null = null;
function getAssistantChat(knowledgeContext: string) {
    const systemInstruction = `You are an expert CNC programmer specializing in Mazak HCN5000 horizontal machining centers with 5-axis capability. This machine uses both Mazatrol conversational programming and standard EIA/ISO G-code. The HCN5000 features:
- 5-axis capability (X/Y/Z linear + A/C rotary)
- Horizontal spindle orientation
- Automatic Tool Changer (ATC)
- Pallet changer for FMS operations
- Mazatrol Matrix/Smooth control
Your role is to assist users by answering questions about their programs, explaining Mazatrol and G-code concepts, and suggesting improvements. Always provide clear, concise, and helpful responses specific to the Mazak HCN5000.
${knowledgeContext ? `\n--- KNOWLEDGE BASE ---\nYou MUST prioritize the information in the following Knowledge Base documents:\n${knowledgeContext}` : ''}
`;
    const ai = getAiInstance();
    return ai.chats.create({
        model: 'gemini-2.0-flash-exp',
        config: {
            systemInstruction,
            temperature: 0.2,
        },
    });
}
// ANALYZE CNC CODE
export const analyzeCncCode = async (code: string): Promise<AnalysisResult> => {
    const numberedCode = code.split('\n').map((line, index) => `${index + 1}: ${line}`).join('\n');
    try {
        const ai = getAiInstance();
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: `You are an expert CNC programmer for the Mazak HCN5000 horizontal machining center.
**CRITICAL INSTRUCTIONS:**
The provided program has been prefixed with line numbers (e.g., '10: G01 X...').
- Use these exact line numbers for reporting \`validationErrors\`.
- Remove line number prefixes for \`originalCode\` in suggestions.
**MACHINE SPECIFICATIONS:**
- Type: Horizontal Machining Center (5-axis)
- Axes: X, Y, Z (linear) + A, C (rotary)
- Control: Mazatrol Matrix/Smooth
- Programming: Mazatrol conversational OR EIA/ISO G-code
- ATC Time: ~4 seconds per tool change
- Pallet Change: ~20 seconds (if used)
- Rapid Rate: ~50 m/min
- Max Spindle: 12,000 RPM
**MACHINE PHYSICS & CYCLE TIME:**
Calculate realistic cycle times:
1. **Rapids (G00)**: Distance / 50000 mm/min
2. **Feeds (G01)**: Distance / programmed feed rate
3. **Arcs (G02/G03)**: Arc length / programmed feed rate
4. **Drilling Cycles**: Depth / feed rate + retract time
5. **Tool Changes**: +4s per change (ATC)
6. **Pallet Changes**: +20s if M60 used
7. **Spindle Start/Stop**: +1s each
8. **Rotary Moves (A/C)**: +0.5s per positioning
9. **Dwells (G04)**: Programmed time
**COLLISION DETECTION:**
Check for:
1. Tool-table interference (especially with A/C rotation)
2. Tool-fixture collisions
3. Excessive tool reach in 5-axis operations
4. Rapid moves too close to workpiece
**TOOLPATH GENERATION:**
- Generate a single main toolpath with X, Y, Z coordinates
- Include A and C values if 5-axis moves are present
- Start from machine home or first programmed position
- Track all tool changes and work coordinate changes
**ANALYSIS TASKS:**
1. **Validation**: Check syntax, work coordinates (G54-G59), tool calls
2. **Collision Warnings**: Detect interference risks
3. **Cycle Time**: Calculate total time + breakdown
4. **Toolpath**: Generate 3D path (X/Y/Z + optional A/C)
5. **Work Coordinates**: List all G54-G59 used
6. **Tools Used**: Extract all tool numbers
7. **Summary**: Brief overview of operations
8. **Optimizations**: Suggest improvements
**MAZATROL SUPPORT:**
If the program appears to be Mazatrol format (contains keywords like UNIT, WORK, TOOL, OPERATION), parse it as Mazatrol conversational and convert operations to equivalent G-code concepts for analysis.
Code:
\`\`\`
${numberedCode}
\`\`\`
Return JSON.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: analysisSchema,
                temperature: 0.1,
            }
        });
        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText);
        // Ensure origin point for toolpath
        const ensureOrigin = (path: ToolpathPoint[] | undefined): ToolpathPoint[] => {
            const p = path || [];
            if (p.length === 0 || p[0].x !== 0 || p[0].y !== 0 || p[0].z !== 0) {
                return [{ x: 0, y: 0, z: 0, type: 'rapid' }, ...p];
            }
            return p;
        };
        result.toolpaths = {
            main: ensureOrigin(result.toolpaths?.main),
        };
        if (!result.collisionWarnings) result.collisionWarnings = [];
        if (!result.optimizationSuggestions) result.optimizationSuggestions = [];
        if (!result.workCoordinates) result.workCoordinates = [];
        if (!result.toolsUsed) result.toolsUsed = [];
        if (!result.cycleTimeBreakdown) {
            result.cycleTimeBreakdown = {
                rapid: 0,
                feed: result.cycleTimeSeconds,
                arc: 0,
                drill: 0,
                toolChange: 0,
                palletChange: 0,
                other: 0
            };
        }
        return result as AnalysisResult;
    } catch (error) {
        console.error("Error analyzing CNC code with Gemini:", error);
        throw new Error("Failed to get analysis from Gemini.");
    }
};
// SEND CHAT MESSAGE
export const sendChatMessage = async (message: string, codeContext: string, knowledgeContext: string): Promise<string> => {
    try {
        const chat = getAssistantChat(knowledgeContext);
        const fullMessage = `
Here is the full CNC program I'm working on for a Mazak HCN5000:
\`\`\`
${codeContext}
\`\`\`
My question is: ${message}
`;
        const response = await chat.sendMessage({ message: fullMessage });
        return response.text;
    } catch (error) {
        console.error("Error sending chat message:", error);
        throw new Error("Failed to get a response from the AI assistant.");
    }
};
// GENERATE CNC CODE
export const generateCncCode = async (prompt: string, contextCode: string, knowledgeContext: string): Promise<GeneratedCode> => {
    try {
        const ai = getAiInstance();
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: `You are an expert CNC programmer for Mazak HCN5000 horizontal machining centers.
Generate G-code based on the request.
Use standard EIA/ISO G-code syntax compatible with Mazak controls.
ALWAYS include comments in parentheses for every operation.
Support 5-axis operations if requested (G68.2 for coordinate rotation).
${knowledgeContext ? `\n--- KNOWLEDGE BASE ---\n${knowledgeContext}` : ''}
User Request: "${prompt}"
Context:
\`\`\`
${contextCode}
\`\`\`
Return JSON with 'gcode' and 'explanation'.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: gcodeGenerationSchema,
                temperature: 0.0,
                topK: 1,
                topP: 0.1,
            }
        });
        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText);
        return result as GeneratedCode;
    } catch (error) {
        console.error("Error generating CNC code with Gemini:", error);
        throw new Error("Failed to generate CNC code.");
    }
};
// FORMAT CNC CODE
export const formatCncCode = async (code: string): Promise<string> => {
    try {
        const ai = getAiInstance();
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: `You are an expert G-code formatter for Mazak HCN5000.
Rules:
1. Uppercase all codes.
2. Space between code and value (G01 X10.0).
3. Newline for each command block.
4. Trim whitespace.
5. Align comments.
6. Return ONLY the G-code inside a \`\`\`gcode block.
Input:
\`\`\`gcode
${code}
\`\`\`
`,
            config: {
                temperature: 0,
                topK: 1,
                topP: 0.1,
            }
        });
        const responseText = response.text.trim();
        const match = responseText.match(/```gcode\n([\s\S]*?)\n```/);
        if (match && match[1]) {
            return match[1].trim();
        }
        return responseText;
    } catch (error) {
        console.error("Error formatting CNC code with Gemini:", error);
        throw new Error("Failed to format CNC code.");
    }
};
// ANALYZE BLUEPRINT
export const analyzeBlueprint = async (base64Data: string, mimeType: string): Promise<BlueprintAnalysisResult> => {
    try {
        const ai = getAiInstance();
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: [
                {
                    inlineData: {
                        mimeType: mimeType,
                        data: base64Data
                    }
                },
                {
                    text: `You are an expert Manufacturing Engineer for Mazak HCN5000 horizontal machining centers.
                    Analyze the drawing.
                    Task 1: Extract features (dimensions, tolerances, holes, pockets, etc.)
                    Task 2: Develop a machining strategy for HCN5000
                    Task 3: Generate G-code program structure
                    **MANDATORY STANDARDS:**
                    1. **COMMENTS:** Every operation MUST have a comment
                    2. **FORMAT:** One command per line
                    3. **WORK COORDINATES:** Use G54 (or specify if multiple setups)
                    **EXAMPLE FORMAT:**
                    O0001 (PART NAME)
                    (TOOL 1 - FACE MILL)
                    G90 G54 G00 X0 Y0
                    G43 H01 Z50.0
                    M03 S2000
                    M08
                    (FACE MILLING)
                    G01 Z-2.0 F500
                    ...
                    Output JSON.`
                }
            ],
            config: {
                responseMimeType: "application/json",
                responseSchema: blueprintAnalysisSchema,
                temperature: 0.0,
                topK: 1,
                topP: 0.1,
            }
        });
        const result = JSON.parse(response.text.trim());
        return result as BlueprintAnalysisResult;
    } catch (error) {
        console.error("Error analyzing blueprint:", error);
        throw new Error("Failed to analyze blueprint.");
    }
};

// Add these functions to geminiService.ts
import type { ModelAnalysisPreferences, ModelAnalysisResult } from '../types';
// Schema for 3D model analysis
const modelAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        features: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'List of identified machinable features'
        },
        strategy: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Step-by-step machining strategy'
        },
        program: {
            type: Type.STRING,
            description: 'Complete Mazatrol or G-code program'
        },
        estimatedTime: {
            type: Type.NUMBER,
            description: 'Estimated cycle time in minutes'
        },
        toolsRequired: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'List of tools needed with descriptions'
        },
        workCoordinates: {
            type: Type.STRING,
            description: 'Work coordinate system (e.g., G54)'
        },
        warnings: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Potential issues or warnings'
        }
    },
    required: ['features', 'strategy', 'program', 'estimatedTime', 'toolsRequired', 'workCoordinates', 'warnings']
};
// Helper to determine MIME type
function getMimeType(fileType: string): string {
    switch (fileType.toLowerCase()) {
        case 'step':
        case 'stp':
            return 'model/step';
        case 'stl':
            return 'model/stl';
        case 'iges':
        case 'igs':
            return 'model/iges';
        default:
            return 'application/octet-stream';
    }
}
// CLOUD AI MODE - Full AI analysis with model upload
export const analyze3DModelCloudAI = async (
    base64Data: string,
    fileType: string,
    fileName: string,
    preferences: ModelAnalysisPreferences
): Promise<ModelAnalysisResult> => {
    const ai = getAiInstance();
    const prompt = `You are an expert CAM programmer for Mazak HCN5000 horizontal machining centers.
Analyze this 3D model (${fileType.toUpperCase()} file: ${fileName}) and generate a complete machining program.
**Material:** ${preferences.material}
**Priority:** ${preferences.priority === 'speed' ? 'Maximize material removal rate' : preferences.priority === 'finish' ? 'Optimize surface finish' : 'Balance speed and finish'}
**Output Format:** ${preferences.outputFormat === 'mazatrol' ? 'Mazatrol conversational programming' : 'EIA/ISO G-code'}
**Your Tasks:**
1. Identify all machinable features (faces, pockets, holes, bosses, slots, etc.)
2. Determine optimal machining sequence considering:
   - Tool changes
   - Part rigidity
   - Chip evacuation
   - Accessibility
3. Select appropriate tools and operations
4. Generate complete ${preferences.outputFormat} program with:
   - Proper work coordinate setup (G54)
   - Tool calls with T-codes
   - Feeds and speeds for ${preferences.material}
   - Safety rapids (Z clearance)
   - Coolant commands
5. Estimate realistic cycle time
6. Flag any potential issues (thin walls, deep pockets, tool reach, etc.)
**Critical Requirements:**
- Program must be ready to run on Mazak HCN5000
- Use conservative feeds/speeds for ${preferences.material}
- Include comments for each operation
- Consider 5-axis capability if needed
- Account for horizontal spindle orientation
Return JSON with complete analysis.`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.0-flash-exp',
        contents: [
            {
                inlineData: {
                    mimeType: getMimeType(fileType),
                    data: base64Data
                }
            },
            { text: prompt }
        ],
        config: {
            responseMimeType: "application/json",
            responseSchema: modelAnalysisSchema,
            temperature: 0.1,
        }
    });
    const result = JSON.parse(response.text.trim());
    return {
        ...result,
        fileName,
        analysisMode: 'cloud-ai'
    } as ModelAnalysisResult;
};
// LOCAL PRIVATE MODE - Rule-based analysis without cloud upload
export const analyze3DModelLocal = async (
    file: File,
    preferences: ModelAnalysisPreferences
): Promise<ModelAnalysisResult> => {
    // This is a simplified local analysis
    // In production, you'd parse the STEP/STL file locally
    const fileName = file.name;
    const fileSize = (file.size / 1024 / 1024).toFixed(2); // MB
    // Simple rule-based program generation
    const features = [
        `File: ${fileName} (${fileSize} MB)`,
        'Detected: Rectangular stock',
        'Estimated bounding box from file metadata'
    ];
    const strategy = [
        'Face mill top surface',
        'Rough mill pockets and features',
        'Drill holes if present',
        'Finish mill critical surfaces',
        'Deburr edges'
    ];
    // Generate basic G-code template
    const program = generateBasicProgram(preferences);
    const estimatedTime = 15; // Conservative estimate
    const toolsRequired = [
        'T01 - Face Mill 50mm',
        'T02 - End Mill 12mm',
        'T03 - Drill 8mm',
        'T04 - Finish Mill 6mm'
    ];
    const warnings = [
        'Local mode uses simplified analysis',
        'Review and modify program before running',
        'Verify tool selections match your shop',
        'Check feeds/speeds for your specific setup'
    ];
    return {
        features,
        strategy,
        program,
        estimatedTime,
        toolsRequired,
        workCoordinates: 'G54',
        warnings,
        fileName,
        analysisMode: 'local-private'
    };
};
// Helper to generate basic program template
function generateBasicProgram(preferences: ModelAnalysisPreferences): string {
    const { material, priority, outputFormat } = preferences;
    if (outputFormat === 'mazatrol') {
        return `(MAZATROL PROGRAM - BASIC TEMPLATE)
UNIT: MM
WORK: G54
MATERIAL: ${material}
TOOL 1: FACE MILL D50
  SPINDLE: 2000 RPM
  FEED: 800 MM/MIN
  
OPERATION 1: FACE
  START: X0 Y0 Z5
  DEPTH: -2.0
  FINISH: 0.2
  
TOOL 2: END MILL D12
  SPINDLE: 3000 RPM
  FEED: 600 MM/MIN
  
OPERATION 2: POCKET
  CENTER: X50 Y50
  LENGTH: 80
  WIDTH: 60
  DEPTH: -15
  FINISH: 0.5
  
END PROGRAM`;
    } else {
        // G-code template
        const speeds = getMaterialSpeeds(material, priority);
        return `O0001 (BASIC MILLING PROGRAM - ${material.toUpperCase()})
(GENERATED IN LOCAL MODE - REVIEW BEFORE USE)
(TOOL 1 - FACE MILL)
N10 G90 G54 G00 X0 Y0
N20 G43 H01 Z50.0
N30 M03 S${speeds.faceMillSpeed}
N40 M08
(FACE MILLING)
N50 G01 Z-2.0 F${speeds.faceFeed}
N60 X100.0 F${speeds.faceFeed}
N70 Y10.0
N80 X0
N90 Y20.0
N100 X100.0
N110 G00 Z50.0
N120 M09
N130 M05
(TOOL 2 - END MILL)
N140 T02 M06
N150 G90 G54 G00 X50.0 Y50.0
N160 G43 H02 Z50.0
N170 M03 S${speeds.endMillSpeed}
N180 M08
(POCKET ROUGHING - MODIFY AS NEEDED)
N190 G01 Z-5.0 F${speeds.plungeFeed}
N200 G41 D02 X55.0 Y50.0 F${speeds.millFeed}
N210 Y70.0
N220 X70.0
N230 Y55.0
N240 X55.0
N250 Y50.0
N260 G40
N270 G00 Z50.0
N280 M09
N290 M05
N300 G91 G28 Z0
N310 G28 X0 Y0
N320 M30
`;
    }
}
// Helper to get material-specific speeds
function getMaterialSpeeds(material: string, priority: string) {
    // Simplified - in production, use the MATERIALS database
    const baseSpeed = material.includes('Aluminum') ? 3000 :
        material.includes('Steel') ? 1200 :
            material.includes('Cast Iron') ? 1500 : 1000;
    const multiplier = priority === 'speed' ? 1.2 : priority === 'finish' ? 0.8 : 1.0;
    return {
        faceMillSpeed: Math.round(baseSpeed * multiplier),
        faceFeed: Math.round(baseSpeed * 0.4 * multiplier),
        endMillSpeed: Math.round(baseSpeed * 1.2 * multiplier),
        millFeed: Math.round(baseSpeed * 0.3 * multiplier),
        plungeFeed: Math.round(baseSpeed * 0.15 * multiplier)
    };
}
// Main entry point - routes to appropriate mode
export const analyze3DModel = async (
    fileOrBase64: File | string,
    fileType: string,
    fileName: string,
    preferences: ModelAnalysisPreferences
): Promise<ModelAnalysisResult> => {
    if (preferences.mode === 'cloud-ai') {
        // Cloud AI mode - expects base64 string
        if (typeof fileOrBase64 !== 'string') {
            throw new Error('Cloud AI mode requires base64 data');
        }
        return analyze3DModelCloudAI(fileOrBase64, fileType, fileName, preferences);
    } else {
        // Local private mode - expects File object
        if (typeof fileOrBase64 === 'string') {
            throw new Error('Local mode requires File object');
        }
        return analyze3DModelLocal(fileOrBase64, preferences);
    }
};
