import { gCodes, mCodes, addressCodes } from '../data/cnc-codes';

let providerRegistered = false;

/**
 * Registers a context-aware completion provider for the Citizen CNC language.
 * @param monacoInstance The Monaco editor instance from `useMonaco`.
 */
export function registerCitizenCncCompletionProvider(monacoInstance: any) {
    if (providerRegistered) {
        return;
    }
    
    monacoInstance.languages.registerCompletionItemProvider('citizen-cnc', {
        triggerCharacters: ['G', 'M', 'T', '('], // Added '(' to trigger comment suggestions
        provideCompletionItems: (model: any, position: any) => {
            const textUntilPosition = model.getValueInRange({
                startLineNumber: position.lineNumber,
                startColumn: 1,
                endLineNumber: position.lineNumber,
                endColumn: position.column
            });

            // 1. Comment Auto-Fill Logic
            // If the user just typed '(', suggest existing comments found in the program
            if (textUntilPosition.endsWith('(')) {
                const existingComments = new Set<string>();
                const commentRegex = /\((.+?)\)/g;

                // SCAN ALL MODELS: Iterate through all editor models to find comments across $1, $2, $3
                const models = monacoInstance.editor.getModels();
                models.forEach((m: any) => {
                    if (m.getLanguageId() === 'citizen-cnc') {
                        const fullText = m.getValue();
                        let match;
                        while ((match = commentRegex.exec(fullText)) !== null) {
                            const content = match[1].trim();
                            if (content) {
                                existingComments.add(content);
                            }
                        }
                    }
                });

                const commentSuggestions = Array.from(existingComments).map(comment => ({
                    label: comment, // Display the content (e.g., "TURN OD")
                    kind: monacoInstance.languages.CompletionItemKind.Text,
                    detail: 'Existing Comment',
                    documentation: 'Auto-fill from program history',
                    insertText: comment + ')', // Insert content + closing bracket
                    sortText: '000', // Ensure these appear at the top
                    range: {
                        startLineNumber: position.lineNumber,
                        endLineNumber: position.lineNumber,
                        startColumn: position.column,
                        endColumn: position.column
                    }
                }));

                return { suggestions: commentSuggestions };
            }

            // 2. Standard G/M/Address Code Logic
            const word = model.getWordUntilPosition(position);
            const range = {
                startLineNumber: position.lineNumber,
                endLineNumber: position.lineNumber,
                startColumn: word.startColumn,
                endColumn: word.endColumn,
            };

            const createCompletionItem = (code: any) => ({
                label: code.label,
                kind: monacoInstance.languages.CompletionItemKind.Function,
                documentation: {
                    value: code.documentation,
                    isTrusted: true,
                },
                insertText: code.insertText,
                insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
                range: range,
            });

            const gCodeSuggestions = gCodes.map(createCompletionItem);
            const mCodeSuggestions = mCodes.map(createCompletionItem);
            const addressSuggestions = addressCodes.map(createCompletionItem);
            
            const currentWord = word.word.toUpperCase();
            if (currentWord.startsWith('G')) {
                return { suggestions: gCodeSuggestions };
            }
            if (currentWord.startsWith('M')) {
                return { suggestions: mCodeSuggestions };
            }

            // Default: suggest all codes if starting a new word or other chars
            return {
                suggestions: [...gCodeSuggestions, ...mCodeSuggestions, ...addressSuggestions],
            };
        }
    });

    providerRegistered = true;
}