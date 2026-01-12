
import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types';
import { SendIcon, LoadingIcon, SparklesIcon, KnowledgeIcon } from './IconComponents';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface AssistantPanelProps {
  history: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (message: string) => void;
  knowledgeFileCount: number;
}

const MarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
            code({node, inline, className, children, ...props}) {
                const match = /language-(\w+)/.exec(className || '');
                const lang = match ? match[1] : 'gcode'; // Default to gcode
                return !inline ? (
                    <pre className="bg-gray-900/70 p-3 rounded-md my-2 text-sm text-cyan-200 overflow-x-auto">
                        <code className={`language-${lang}`} {...props}>
                            {String(children).replace(/\n$/, '')}
                        </code>
                    </pre>
                ) : (
                    <code className="bg-gray-700 text-cyan-300 px-1 py-0.5 rounded text-sm" {...props}>
                        {children}
                    </code>
                );
            },
            p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
            ul: ({node, ...props}) => <ul className="list-disc list-inside mb-2" {...props} />,
            ol: ({node, ...props}) => <ol className="list-decimal list-inside mb-2" {...props} />,
            li: ({node, ...props}) => <li className="mb-1" {...props} />,
        }}
      >
        {content}
      </ReactMarkdown>
    );
};


export const AssistantPanel: React.FC<AssistantPanelProps> = ({ history, isLoading, onSendMessage, knowledgeFileCount }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [history, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-800 text-gray-300">
      <div className="flex-grow p-4 space-y-4 overflow-y-auto">
        {history.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 text-center">
            <SparklesIcon className="w-16 h-16 mb-4" />
            <h2 className="text-xl font-semibold">AI Assistant</h2>
            {knowledgeFileCount > 0 ? (
                <p className="mt-2 text-green-400">
                    Ready to assist! Using your <span className="font-bold">{knowledgeFileCount}</span> knowledge file(s) for context.
                </p>
            ) : (
                <p className="mt-2">Ask me anything about your CNC program!</p>
            )}
            <p className="text-sm mt-1">For example: "Explain what line N10 does" or "How can I optimize the turning cycle?"</p>
          </div>
        )}
        {history.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-xl lg:max-w-2xl px-4 py-3 rounded-lg ${
                msg.role === 'user' ? 'bg-cyan-800/60 text-white' : 'bg-gray-700/50 text-gray-200'
              }`}
            >
              <div className="prose prose-sm prose-invert max-w-none">
                 <MarkdownRenderer content={msg.content} />
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="max-w-xl lg:max-w-2xl px-4 py-3 rounded-lg bg-gray-700/50 text-gray-200 flex items-center space-x-2">
                <LoadingIcon className="w-5 h-5" />
                <span>Thinking...</span>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-4 border-t border-gray-700">
        {knowledgeFileCount > 0 && (
            <div className="flex items-center text-xs text-green-300 bg-green-900/50 px-3 py-1.5 rounded-md mb-3">
                <KnowledgeIcon className="w-4 h-4 mr-2" />
                <span>Using <span className="font-bold">{knowledgeFileCount}</span> file(s) from your knowledge base for context.</span>
            </div>
        )}
        <form onSubmit={handleSubmit} className="flex items-center space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask the assistant..."
            disabled={isLoading}
            className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-shadow disabled:opacity-50"
            aria-label="Chat input"
          />
          <button
            type="submit"
            disabled={isLoading || input.trim() === ''}
            className="p-2.5 bg-cyan-600 text-white rounded-full hover:bg-cyan-700 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
            aria-label="Send message"
          >
            <SendIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
