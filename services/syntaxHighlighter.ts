
// The monaco instance is passed in at runtime from a component.
// This file defines the language configuration and theme for Citizen CNC code.

export const citizenCncLanguageId = 'citizen-cnc';

const citizenLanguageConfig = {
  // Ensure we handle casing correctly (G00 vs g00)
  ignoreCase: true,
  
  // Define the tokenizer for Citizen CNC G-code
  tokenizer: {
    root: [
      // 1. Whitespace
      { include: '@whitespace' },

      // Comments
      [/\(.*?\)/, 'citizen-comment'],
      [/;.*$/, 'citizen-comment'],
      
      // Block numbers (e.g., N100)
      [/N\d+/, 'citizen-identifier'],
      
      // --- Specific G-Code Color Grouping ---
      // Using unique token names to prevent vs-dark inheritance issues
      
      // Motion (G00-G03): Cyan
      [/G0?[0-3](?![0-9])/, 'citizen-g-motion'],
      
      // Sync/Queue Groups (Decades)
      [/G60\d/, 'citizen-g-600'], // 600-609 (Gold)
      [/G61\d/, 'citizen-g-610'], // 610-619 (Orange/Coral)
      [/G62\d/, 'citizen-g-620'], // 620-629 (Teal)
      [/G63\d/, 'citizen-g-630'], // 630-639 (Purple)
      [/G64\d/, 'citizen-g-640'], // 640-649 (Green)
      
      // High G-codes (650+)
      [/G6[5-9]\d/, 'citizen-g-650'], // 650+ (Pink)
      
      // Cycles (G70-G89): Red
      [/G[78]\d/, 'citizen-g-cycle'],
      
      // Generic G and M codes (Catch-all)
      [/[GM]\d+(\.\d+)?/, 'citizen-keyword'],
      
      // Tool calls (e.g., T0101)
      [/T\d+/, 'citizen-tag'],
      
      // Axes
      [/[XZCY]\-?[\d\.]+/, 'citizen-axis'],
      
      // Parameters
      [/[UWIK]\-?[\d\.]+/, 'citizen-param-arc'],
      [/[FS]\-?[\d\.]+/, 'citizen-feed'],
      [/[PQRDE]\-?[\d\.]+/, 'citizen-param-cycle'],
      
      // Wait Codes (!1, !2L100)
      [/![0-9L!]+/, 'citizen-wait'],

      // Fallback
      [/[A-Z]\-?[\d\.]+/, 'citizen-operator'],
    ],
    
    whitespace: [
      [/[ \t\r\n]+/, 'white'],
    ],
  },
};


/**
 * Registers the custom language and theme for Citizen CNC code with a Monaco editor instance.
 * @param monacoInstance The Monaco editor instance, usually obtained from the `useMonaco` hook.
 */
export function registerCitizenCncLanguage(monacoInstance: any) {
    if (!monacoInstance) return;

    // 1. Register language ID if not exists
    const languages = monacoInstance.languages.getLanguages();
    if (!languages.some((lang: any) => lang.id === citizenCncLanguageId)) {
        monacoInstance.languages.register({ id: citizenCncLanguageId });
    }

    // 2. ALWAYS update the tokens provider (Force refresh of rules)
    monacoInstance.languages.setMonarchTokensProvider(citizenCncLanguageId, citizenLanguageConfig);

    // 3. Define the Custom Theme with Distinct Colors (DARK)
    monacoInstance.editor.defineTheme('citizen-dark', {
        base: 'vs-dark',
        inherit: true, 
        rules: [
            // Distinct G-Code Groups
            { token: 'citizen-g-motion', foreground: '22d3ee', fontStyle: 'bold' }, // Cyan
            
            { token: 'citizen-g-600', foreground: 'FFD700', fontStyle: 'bold' }, // Gold (600-609)
            { token: 'citizen-g-610', foreground: 'FF4500', fontStyle: 'bold' }, // OrangeRed (610-619)
            { token: 'citizen-g-620', foreground: '00CED1', fontStyle: 'bold' }, // DarkTurquoise (620-629)
            { token: 'citizen-g-630', foreground: 'DA70D6', fontStyle: 'bold' }, // Orchid (630-639)
            { token: 'citizen-g-640', foreground: '7FFF00', fontStyle: 'bold' }, // Chartreuse (640-649)
            { token: 'citizen-g-650', foreground: 'FF1493', fontStyle: 'bold' }, // DeepPink (650+)
            
            { token: 'citizen-g-cycle', foreground: 'FF6347' },       // Tomato (Cycles)
            { token: 'citizen-wait', foreground: 'FFFFFF', background: 'FF0000', fontStyle: 'bold underline' }, // White on Red context (Wait)
            
            // Syntax Basics
            { token: 'citizen-keyword', foreground: 'C586C0' },        // Purple (Generic G/M)
            { token: 'citizen-comment', foreground: '6A9955' },        // Green
            { token: 'citizen-identifier', foreground: 'DCDCAA' },     // Yellow-ish (N-numbers)
            { token: 'citizen-tag', foreground: '4EC9B0' },            // Teal (Tools)
            { token: 'citizen-axis', foreground: '9CDCFE' },           // Light Blue (X,Z)
            { token: 'citizen-feed', foreground: 'B5CEA8' },           // Olive (F, S)
            { token: 'citizen-param-arc', foreground: 'CE9178' },      // Orange (I, K)
            { token: 'citizen-param-cycle', foreground: 'DCDCAA' },    // Yellow (P, Q)
            { token: 'citizen-operator', foreground: 'D4D4D4' },       // Gray
        ],
        colors: {
            'editor.background': '#1f2937', 
            'editor.lineHighlightBackground': '#374151',
        }
    });

    // 4. Define the Custom Theme with Distinct Colors (LIGHT)
    // Using darker, richer colors for visibility on white background
    monacoInstance.editor.defineTheme('citizen-light', {
        base: 'vs',
        inherit: true, 
        rules: [
            // Distinct G-Code Groups (Darker for Light Mode)
            { token: 'citizen-g-motion', foreground: '0891b2', fontStyle: 'bold' }, // Cyan-700
            
            { token: 'citizen-g-600', foreground: 'B8860B', fontStyle: 'bold' }, // DarkGoldenRod
            { token: 'citizen-g-610', foreground: 'c2410c', fontStyle: 'bold' }, // Orange-700
            { token: 'citizen-g-620', foreground: '0f766e', fontStyle: 'bold' }, // Teal-700
            { token: 'citizen-g-630', foreground: '7e22ce', fontStyle: 'bold' }, // Purple-700
            { token: 'citizen-g-640', foreground: '4d7c0f', fontStyle: 'bold' }, // Lime-700
            { token: 'citizen-g-650', foreground: 'be185d', fontStyle: 'bold' }, // Pink-700
            
            { token: 'citizen-g-cycle', foreground: 'dc2626' },       // Red-600
            { token: 'citizen-wait', foreground: 'FFFFFF', background: 'FF0000', fontStyle: 'bold underline' }, 
            
            // Syntax Basics
            { token: 'citizen-keyword', foreground: '9333ea' },        // Purple-600
            { token: 'citizen-comment', foreground: '166534' },        // Green-700
            { token: 'citizen-identifier', foreground: '854d0e' },     // Yellow-800 (N-numbers)
            { token: 'citizen-tag', foreground: '0d9488' },            // Teal-600
            { token: 'citizen-axis', foreground: '0369a1' },           // Sky-700
            { token: 'citizen-feed', foreground: '65a30d' },           // Lime-600
            { token: 'citizen-param-arc', foreground: 'ea580c' },      // Orange-600
            { token: 'citizen-param-cycle', foreground: 'ca8a04' },    // Yellow-600
            { token: 'citizen-operator', foreground: '4b5563' },       // Gray-600
        ],
        colors: {
            'editor.background': '#ffffff', 
            'editor.lineHighlightBackground': '#f3f4f6',
        }
    });
}
