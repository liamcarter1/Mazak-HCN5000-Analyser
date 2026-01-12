
import React, { useState } from 'react';
import type { Subprogram } from '../types';
import { SaveIcon, TrashIcon, AddTemplateIcon, CodeIcon } from './IconComponents';

interface SubprogramManagerProps {
  isOpen: boolean;
  onClose: () => void;
  subprograms: Subprogram[];
  onSaveSubprogram: (sub: Subprogram) => void;
  onDeleteSubprogram: (id: string) => void;
  onInsertCall: (progNum: string) => void;
  onInsertDefinition: (code: string) => void;
}

// Fallback ID generator for environments where crypto.randomUUID is not available
const generateId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const SubprogramManager: React.FC<SubprogramManagerProps> = ({
  isOpen,
  onClose,
  subprograms,
  onSaveSubprogram,
  onDeleteSubprogram,
  onInsertCall,
  onInsertDefinition,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [programNumber, setProgramNumber] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  if (!isOpen) return null;

  const handleEdit = (sub: Subprogram) => {
    setEditingId(sub.id);
    setProgramNumber(sub.programNumber);
    setName(sub.name);
    setCode(sub.code);
  };

  const handleNew = () => {
    setEditingId(null);
    setProgramNumber('');
    setName('');
    setCode('');
  };

  const handleSave = () => {
    if (!programNumber || !name) return;

    const newSub: Subprogram = {
      id: editingId || generateId(),
      programNumber,
      name,
      code,
    };

    onSaveSubprogram(newSub);
    handleNew();
  };

  const handleInsertDef = () => {
      // Format the definition block standardly
      const defBlock = `\nO${programNumber} (${name})\n${code}\nM99\n`;
      onInsertDefinition(defBlock);
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-4xl h-[80vh] flex overflow-hidden border border-gray-600">
        
        {/* Sidebar List */}
        <div className="w-1/3 border-r border-gray-700 flex flex-col bg-gray-900/50">
          <div className="p-4 border-b border-gray-700 flex justify-between items-center">
            <h3 className="text-white font-semibold">Subprograms</h3>
            <button 
              onClick={handleNew}
              className="p-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
              title="New Subprogram"
            >
              <AddTemplateIcon className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-grow overflow-y-auto p-2 space-y-2">
            {subprograms.map(sub => (
              <div 
                key={sub.id} 
                className={`p-3 rounded cursor-pointer border transition-colors ${editingId === sub.id ? 'bg-cyan-900/30 border-cyan-500' : 'bg-gray-800 border-gray-700 hover:border-gray-500'}`}
                onClick={() => handleEdit(sub)}
              >
                <div className="flex justify-between items-start">
                    <div>
                        <span className="font-mono text-cyan-400 font-bold">O{sub.programNumber}</span>
                        <p className="text-sm text-gray-300 font-medium">{sub.name}</p>
                    </div>
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDeleteSubprogram(sub.id); }}
                        className="text-gray-500 hover:text-red-400"
                    >
                        <TrashIcon className="w-4 h-4" />
                    </button>
                </div>
              </div>
            ))}
            {subprograms.length === 0 && (
                <p className="text-gray-500 text-sm text-center mt-10 italic">No subprograms saved.</p>
            )}
          </div>
        </div>

        {/* Editor Area */}
        <div className="w-2/3 flex flex-col">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-800">
                <h3 className="text-white font-semibold">{editingId ? 'Edit Subprogram' : 'New Subprogram'}</h3>
                <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
            </div>
            
            <div className="p-6 flex-grow overflow-y-auto space-y-4">
                <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-1">
                        <label className="block text-sm font-medium text-gray-400 mb-1">Program No.</label>
                        <div className="relative">
                            <span className="absolute left-3 top-2 text-gray-500 font-mono">O</span>
                            <input 
                                type="text" 
                                value={programNumber}
                                onChange={e => setProgramNumber(e.target.value.replace(/\D/g, ''))}
                                className="w-full bg-gray-700 border border-gray-600 rounded p-2 pl-7 text-white font-mono focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                                placeholder="1000"
                            />
                        </div>
                    </div>
                    <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
                        <input 
                            type="text" 
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className="w-full bg-gray-700 border border-gray-600 rounded p-2 text-white focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                            placeholder="e.g. Thread Milling Cycle"
                        />
                    </div>
                </div>

                <div className="flex-grow flex flex-col h-full min-h-[300px]">
                    <label className="block text-sm font-medium text-gray-400 mb-1">G-Code Content</label>
                    <textarea 
                        value={code}
                        onChange={e => setCode(e.target.value.toUpperCase())}
                        className="w-full flex-grow bg-gray-900 border border-gray-600 rounded p-3 text-cyan-100 font-mono text-sm focus:ring-2 focus:ring-cyan-500 focus:outline-none resize-none"
                        placeholder="G01 X...&#10;..."
                    />
                    <p className="text-xs text-gray-500 mt-1">Note: O-Number and M99 are added automatically when inserting definition.</p>
                </div>
            </div>

            <div className="p-4 border-t border-gray-700 bg-gray-800 flex justify-between items-center">
                <div className="space-x-2">
                     <button 
                        onClick={() => onInsertCall(programNumber)}
                        disabled={!programNumber}
                        className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 disabled:opacity-50 transition-colors"
                        title="Inserts 'M98 Pxxxx' at cursor"
                    >
                        Insert Call (M98)
                    </button>
                    <button 
                        onClick={handleInsertDef}
                        disabled={!programNumber || !code}
                        className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 disabled:opacity-50 transition-colors"
                        title="Inserts full Oxxxx...M99 block at cursor"
                    >
                        Insert Definition
                    </button>
                </div>
                <button 
                    onClick={handleSave}
                    disabled={!programNumber || !name}
                    className="flex items-center px-6 py-2 bg-cyan-600 text-white font-bold rounded hover:bg-cyan-700 disabled:opacity-50 transition-colors"
                >
                    <SaveIcon className="w-5 h-5 mr-2" />
                    Save Macro
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};
