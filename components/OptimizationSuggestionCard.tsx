import React from 'react';
import type { OptimizationSuggestion } from '../types';
import { SparklesIcon, TimeIcon } from './IconComponents';

interface OptimizationSuggestionCardProps {
  suggestion: OptimizationSuggestion;
  onApply: (originalCode: string, suggestedCode: string) => void;
}

const getSeverityClasses = (severity: OptimizationSuggestion['severity']) => {
  switch (severity) {
    case 'high':
      return {
        border: 'border-purple-500',
        bg: 'bg-purple-500/10',
        text: 'text-purple-300',
        tag: 'bg-purple-500 text-white',
      };
    case 'medium':
      return {
        border: 'border-cyan-500',
        bg: 'bg-cyan-500/10',
        text: 'text-cyan-300',
        tag: 'bg-cyan-500 text-white',
      };
    case 'low':
    default:
      return {
        border: 'border-gray-600',
        bg: 'bg-gray-700/20',
        text: 'text-gray-300',
        tag: 'bg-gray-600 text-gray-200',
      };
  }
};

export const OptimizationSuggestionCard: React.FC<OptimizationSuggestionCardProps> = ({ suggestion, onApply }) => {
  const { title, description, originalCode, suggestedCode, severity, cycleTimeImpact } = suggestion;
  const classes = getSeverityClasses(severity);

  return (
    <div className={`p-4 border-l-4 rounded-r-md ${classes.border} ${classes.bg}`}>
      <div className="flex justify-between items-start">
        <div>
          <h4 className="font-semibold text-white">{title}</h4>
          <p className={`text-sm mt-1 ${classes.text}`}>{description}</p>
        </div>
        <span className={`text-xs font-bold px-2 py-1 rounded-full ${classes.tag} capitalize shrink-0 ml-4`}>{severity} Impact</span>
      </div>

      {cycleTimeImpact && (
        <div className="mt-3 flex items-center text-sm text-cyan-300 bg-cyan-500/10 px-2.5 py-1.5 rounded-md">
            <TimeIcon className="w-4 h-4 mr-2 shrink-0" />
            <span className="font-semibold">{cycleTimeImpact}</span>
        </div>
      )}
      
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h5 className="text-sm font-semibold text-gray-400 mb-1">Original Code</h5>
          <pre className="bg-gray-900/50 p-2 rounded-md text-xs font-mono text-red-300/80 whitespace-pre-wrap overflow-x-auto">
            <code>{originalCode}</code>
          </pre>
        </div>
        <div>
          <h5 className="text-sm font-semibold text-gray-400 mb-1">Suggested Code</h5>
          <pre className="bg-gray-900/50 p-2 rounded-md text-xs font-mono text-green-300/80 whitespace-pre-wrap overflow-x-auto">
            <code>{suggestedCode}</code>
          </pre>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          onClick={() => onApply(originalCode, suggestedCode)}
          className="flex items-center px-3 py-1.5 bg-cyan-600 text-white text-sm font-semibold rounded-md hover:bg-cyan-700 transition-colors duration-200"
        >
          <SparklesIcon className="w-4 h-4 mr-2" />
          Apply Suggestion
        </button>
      </div>
    </div>
  );
};