
import React from 'react';
import type { AnalysisResult, ValidationError } from '../types';
import { ErrorIcon, InfoIcon, SparklesIcon, TimeIcon, WarningIcon } from './IconComponents';
import { OptimizationSuggestionCard } from './OptimizationSuggestionCard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface AnalysisPanelProps {
  result: AnalysisResult;
  onApplySuggestion: (originalCode: string, suggestedCode: string) => void;
  fullCode: string;
}

const getSeverityClass = (severity: ValidationError['severity']) => {
  switch (severity) {
    case 'error':
      return 'border-red-500 bg-red-500/10 text-red-300';
    case 'warning':
      return 'border-yellow-500 bg-yellow-500/10 text-yellow-300';
    case 'info':
      return 'border-blue-400 bg-blue-400/10 text-blue-300';
    default:
      return 'border-gray-600 bg-gray-700/20 text-gray-300';
  }
};

const getSeverityIcon = (severity: ValidationError['severity']) => {
  switch (severity) {
    case 'error':
      return <ErrorIcon className="w-5 h-5 text-red-500" />;
    case 'warning':
      return <WarningIcon className="w-5 h-5 text-yellow-500" />;
    case 'info':
      return <InfoIcon className="w-5 h-5 text-blue-400" />;
  }
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-gray-800 border border-gray-600 p-3 rounded shadow-xl z-50">
                <p className="text-gray-300 font-semibold mb-1">{label}</p>
                <p className="text-cyan-400 font-mono font-bold">
                    {Number(payload[0].value).toFixed(2)}s
                </p>
            </div>
        );
    }
    return null;
};

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({ result, onApplySuggestion, fullCode }) => {
    
    const chartData = result.cycleTimeBreakdown ? [
        { name: 'Rapid (G00)', value: result.cycleTimeBreakdown.rapid, color: '#60a5fa' }, // blue-400
        { name: 'Feed (G01)', value: result.cycleTimeBreakdown.feed, color: '#4ade80' }, // green-400
        { name: 'Arc (G02/3)', value: result.cycleTimeBreakdown.arc, color: '#facc15' }, // yellow-400
        { name: 'Drill', value: result.cycleTimeBreakdown.drill, color: '#f87171' }, // red-400
        { name: 'Tool Chg', value: result.cycleTimeBreakdown.toolChange, color: '#c084fc' }, // purple-400
        { name: 'Other', value: result.cycleTimeBreakdown.other, color: '#9ca3af' }, // gray-400
    ].filter(item => item.value > 0.005) : [];

    // Utility to map Global Line Number -> Section-Relative Line Number
    // This simulates the exact same logic as the CNCEditor splitter to ensure synchronization.
    const getEditorLocation = (globalLine: number) => {
        if (!fullCode) return `Line ${globalLine}`;

        const lines = fullCode.split('\n');
        let currentSection = '$1'; 
        const sectionLineCounts = { '$1': 0, '$2': 0, '$3': 0 };

        for (let i = 0; i < lines.length; i++) {
            const lineNum = i + 1;
            const lineContent = lines[i].trim();
            
            // Markers switch context
            if (lineContent === '$1') { currentSection = '$1'; }
            else if (lineContent === '$2') { currentSection = '$2'; }
            else if (lineContent === '$3') { currentSection = '$3'; }
            
            // If we are ON a marker line, we return Line 1 of that section to be safe
            // because markers themselves don't usually have validation errors unless they are out of place
            if (lineContent === '$1' || lineContent === '$2' || lineContent === '$3') {
                if (lineNum === globalLine) {
                     return `Line 1 (${currentSection})`; 
                }
                continue;
            }
            
            // Increment counter for the active section
            sectionLineCounts[currentSection as keyof typeof sectionLineCounts]++;
            
            if (lineNum === globalLine) {
                const relativeLine = sectionLineCounts[currentSection as keyof typeof sectionLineCounts];
                return `Line ${relativeLine} (${currentSection})`;
            }
        }
        
        return `Line ${globalLine}`;
    };

  return (
    <div className="p-4 space-y-6 text-gray-300">
      {result.collisionWarnings && result.collisionWarnings.length > 0 && (
        <div>
            <h3 className="text-lg font-semibold text-red-400 mb-3 flex items-center">
                <ErrorIcon className="w-6 h-6 mr-2" />
                CRITICAL: Potential Collisions Detected!
            </h3>
            <div className="space-y-3">
                {result.collisionWarnings.map((warning, index) => (
                    <div key={index} className="p-3 border-l-4 rounded-r-md border-red-500 bg-red-500/10 text-red-300">
                        <div className="flex items-start space-x-3">
                            <div className="flex-shrink-0 pt-1">
                                <ErrorIcon className="w-5 h-5 text-red-500" />
                            </div>
                            <div>
                                <p className="font-semibold">
                                    Conflict between {warning.sections.join(' & ')}
                                </p>
                                {warning.lines && warning.lines.length > 0 && (
                                    <p className="text-xs text-red-300/80 mb-1">
                                        Approx. Locations: {warning.lines.map(l => getEditorLocation(l)).join(', ')}
                                    </p>
                                )}
                                <p className="text-sm">{warning.message}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold text-white mb-2">Analysis Summary</h3>
        <p className="text-sm bg-gray-700/50 p-3 rounded-md">{result.summary}</p>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-white mb-2">Cycle Time Analysis</h3>
        <div className="bg-gray-700/50 p-4 rounded-md">
            <div className="flex justify-between items-baseline mb-4">
                <div className="flex items-center space-x-2">
                    <TimeIcon className="w-6 h-6 text-cyan-400" />
                    <span className="text-md font-semibold text-gray-200">Total Estimated Time</span>
                </div>
                <p className="text-2xl font-bold text-white">{result.cycleTimeSeconds.toFixed(2)}s</p>
            </div>

            {chartData.length > 0 ? (
                <div className="h-64 w-full mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            layout="vertical"
                            data={chartData}
                            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#4b5563" horizontal={false} />
                            <XAxis type="number" stroke="#9ca3af" fontSize={12} unit="s" />
                            <YAxis 
                                type="category" 
                                dataKey="name" 
                                stroke="#e5e7eb" 
                                fontSize={12} 
                                width={80}
                                tick={{fill: '#d1d5db'}}
                            />
                            <Tooltip content={<CustomTooltip />} cursor={{fill: 'rgba(255,255,255,0.05)'}} />
                            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            ) : (
                <p className="text-sm text-gray-500 italic text-center py-4">No significant cycle time data available.</p>
            )}
        </div>
      </div>
      
      <div>
        <h3 className="text-lg font-semibold text-white mb-3">Validation Results</h3>
        {result.validationErrors.length === 0 ? (
          <div className="text-green-400 bg-green-500/10 p-3 rounded-md flex items-center">
            <InfoIcon className="w-5 h-5 mr-2"/>
            <p>No issues found. The program appears to be valid.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {result.validationErrors.map((error, index) => (
              <div key={index} className={`p-3 border-l-4 rounded-r-md ${getSeverityClass(error.severity)}`}>
                <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0 pt-1">
                        {getSeverityIcon(error.severity)}
                    </div>
                    <div>
                        <p className="font-semibold">
                            {getEditorLocation(error.line)}: <span className="capitalize">{error.severity}</span>
                        </p>
                        <p className="text-sm">{error.message}</p>
                        {error.suggestion && (
                            <p className="text-xs mt-1 italic text-cyan-400/80">Suggestion: {error.suggestion}</p>
                        )}
                    </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {result.optimizationSuggestions && result.optimizationSuggestions.length > 0 && (
        <div>
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center">
                <SparklesIcon className="w-6 h-6 mr-2 text-purple-400" />
                Optimization Suggestions
            </h3>
            <div className="space-y-4">
                {result.optimizationSuggestions.map((suggestion, index) => (
                    <OptimizationSuggestionCard 
                        key={index}
                        suggestion={suggestion}
                        onApply={onApplySuggestion}
                    />
                ))}
            </div>
        </div>
      )}
    </div>
  );
};
