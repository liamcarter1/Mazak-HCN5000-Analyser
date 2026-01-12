
import type { ValidationError } from '../types';

/**
 * Updates the Monaco editor with markers (squiggles) based on validation errors.
 * @param monaco The Monaco editor instance.
 * @param editor The specific editor instance to update.
 * @param errors An array of validation errors from the analysis.
 */
export function updateEditorMarkers(monaco: any, editor: any, errors: ValidationError[]): void {
  if (!monaco || !editor) {
    return;
  }

  const model = editor.getModel();
  if (!model) {
    return;
  }

  const markers = errors.map(error => {
    // Monaco severity levels: Error = 8, Warning = 4, Info = 2, Hint = 1
    let severity;
    switch (error.severity) {
      case 'error':
        severity = monaco.MarkerSeverity.Error;
        break;
      case 'warning':
        severity = monaco.MarkerSeverity.Warning;
        break;
      case 'info':
        severity = monaco.MarkerSeverity.Info;
        break;
      default:
        severity = monaco.MarkerSeverity.Info;
    }

    // Default to highlighting the entire line if possible
    const line = Math.max(1, error.line);
    const lineContent = model.getLineContent(line) || '';

    return {
      startLineNumber: line,
      startColumn: 1,
      endLineNumber: line,
      endColumn: lineContent.length + 1,
      message: `${error.message}${error.suggestion ? `\nSuggestion: ${error.suggestion}` : ''}`,
      severity: severity,
      source: 'CNC Analyzer',
    };
  });

  // 'cnc-validator' is a unique owner ID for our markers
  monaco.editor.setModelMarkers(model, 'cnc-validator', markers);
}
