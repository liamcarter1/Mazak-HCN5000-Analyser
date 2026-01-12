import React, { useRef } from 'react';
import type { KnowledgeBaseFile } from '../types';
import { KnowledgeIcon, UploadIcon, TrashIcon, LoadingIcon, FileIcon } from './IconComponents';

interface KnowledgeBasePanelProps {
  files: KnowledgeBaseFile[];
  onFileUpload: (files: FileList) => void;
  onDeleteFile: (fileName: string) => void;
  onClearAll: () => void;
  isProcessing: boolean;
}

export const KnowledgeBasePanel: React.FC<KnowledgeBasePanelProps> = ({
  files,
  onFileUpload,
  onDeleteFile,
  onClearAll,
  isProcessing,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      onFileUpload(event.target.files);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="p-4 space-y-4 text-gray-300 h-full flex flex-col">
      <div className="flex-shrink-0">
        <h3 className="text-lg font-semibold text-white mb-2 flex items-center">
          <KnowledgeIcon className="w-6 h-6 mr-2 text-green-400" />
          AI Knowledge Base
        </h3>
        <p className="text-sm text-gray-400 mb-4">
          Upload `.prg` program files or `.pdf` manuals. The AI will use these documents as a source of truth to provide more accurate answers and code.
        </p>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          multiple
          accept=".prg,.pdf,.txt,.nc,.gcode"
          className="hidden"
        />
        <button
          onClick={handleUploadClick}
          disabled={isProcessing}
          className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white font-semibold rounded-md hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors duration-200"
        >
          {isProcessing ? (
            <>
              <LoadingIcon className="w-5 h-5 mr-2" />
              Processing Files...
            </>
          ) : (
            <>
              <UploadIcon className="w-5 h-5 mr-2" />
              Upload Files
            </>
          )}
        </button>
      </div>
      
      <div className="flex-grow overflow-y-auto pr-2 border-t border-gray-700 pt-4">
        {files.length === 0 && !isProcessing ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 text-center">
            <KnowledgeIcon className="w-16 h-16 mb-4" />
            <h2 className="text-xl font-semibold">Your Knowledge Base is Empty</h2>
            <p className="mt-2">Upload files to get started.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {files.map((file) => (
              <div key={file.name} className="flex items-center justify-between bg-gray-700/50 p-2.5 rounded-md animate-fade-in">
                <div className="flex items-center min-w-0">
                  <FileIcon className="w-5 h-5 mr-3 text-gray-400 flex-shrink-0"/>
                  <span className="text-sm text-gray-200 truncate" title={file.name}>{file.name}</span>
                </div>
                <button
                  onClick={() => onDeleteFile(file.name)}
                  className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-colors"
                  aria-label={`Delete ${file.name}`}
                >
                  <TrashIcon className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {files.length > 0 && (
        <div className="flex-shrink-0 pt-4 border-t border-gray-700">
            <button
                onClick={onClearAll}
                className="w-full flex items-center justify-center text-sm px-4 py-2 bg-red-800/80 text-white font-semibold rounded-md hover:bg-red-700 transition-colors duration-200"
            >
                <TrashIcon className="w-4 h-4 mr-2" />
                Clear All Knowledge Files
            </button>
        </div>
      )}
    </div>
  );
};
