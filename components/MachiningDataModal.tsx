
import React, { useState, useEffect } from 'react';
import { SaveIcon, DatabaseIcon } from './IconComponents';

interface MachiningDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  dollarData: string; // Content of $0
  hashData: string;   // Content of #0
  onSave: (dollarContent: string, hashContent: string) => void;
}

export const MachiningDataModal: React.FC<MachiningDataModalProps> = ({
  isOpen,
  onClose,
  dollarData,
  hashData,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<'$0' | '#0'>('$0');
  
  // Local state for both buffers
  const [localDollar, setLocalDollar] = useState('');
  const [localHash, setLocalHash] = useState('');

  // Initialize local state when modal opens with new props
  useEffect(() => {
    if (isOpen) {
        setLocalDollar(dollarData);
        setLocalHash(hashData);
        // Default to showing $0 first, or #0 if $0 is empty and #0 has content
        if (!dollarData && hashData) setActiveTab('#0');
        else setActiveTab('$0');
    }
  }, [isOpen, dollarData, hashData]);

  const handleSave = () => {
    onSave(localDollar, localHash);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-3xl h-[70vh] flex flex-col border border-gray-600">
        
        <div className="p-4 border-b border-gray-700 flex justify-between items-center bg-gray-800 rounded-t-lg">
            <div className="flex items-center space-x-3">
                <DatabaseIcon className="w-6 h-6 text-yellow-400" />
                <h3 className="text-white font-semibold text-lg">Machining Data Editor</h3>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-white text-2xl leading-none">&times;</button>
        </div>

        <div className="p-6 flex-grow flex flex-col overflow-hidden space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400 max-w-md">
                    Edit the setup data for <strong>$0</strong> (Common Vars) and <strong>#0</strong> (System Config). 
                    These blocks are stored separately and re-inserted at the top of your file when saved.
                </p>
                
                <div className="flex bg-gray-700 rounded p-1 shrink-0">
                    <button 
                        onClick={() => setActiveTab('$0')}
                        className={`px-4 py-1.5 rounded text-sm font-bold transition-colors ${activeTab === '$0' ? 'bg-cyan-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                    >
                        $0 Section
                    </button>
                    <button 
                        onClick={() => setActiveTab('#0')}
                        className={`px-4 py-1.5 rounded text-sm font-bold transition-colors ${activeTab === '#0' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                    >
                        #0 Section
                    </button>
                </div>
            </div>

            <div className="flex-grow relative">
                <textarea 
                    value={activeTab === '$0' ? localDollar : localHash}
                    onChange={e => {
                        const val = e.target.value.toUpperCase(); // Auto-capitalize
                        if (activeTab === '$0') setLocalDollar(val);
                        else setLocalHash(val);
                    }} 
                    className={`w-full h-full bg-gray-900 border rounded p-4 font-mono text-sm focus:ring-2 focus:outline-none resize-none ${activeTab === '$0' ? 'border-cyan-500/50 text-cyan-100 focus:ring-cyan-500' : 'border-purple-500/50 text-purple-100 focus:ring-purple-500'}`}
                    placeholder={activeTab === '$0' ? "(ENTER $0 MACHINING DATA HERE...)" : "(ENTER #0 SYSTEM DATA HERE...)"}
                    spellCheck={false}
                />
                <div className={`absolute top-0 right-0 px-2 py-1 text-xs font-bold rounded-bl ${activeTab === '$0' ? 'bg-cyan-900 text-cyan-300' : 'bg-purple-900 text-purple-300'}`}>
                    Editing {activeTab}
                </div>
            </div>
        </div>

        <div className="p-4 border-t border-gray-700 bg-gray-800 rounded-b-lg flex justify-end space-x-3">
            <button 
                onClick={onClose}
                className="px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-600 transition-colors"
            >
                Cancel
            </button>
            <button 
                onClick={handleSave}
                className="flex items-center px-6 py-2 bg-green-600 text-white font-bold rounded hover:bg-green-700 transition-colors"
            >
                <SaveIcon className="w-5 h-5 mr-2" />
                Save Data
            </button>
        </div>
      </div>
    </div>
  );
};
