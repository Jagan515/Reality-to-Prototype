import React from 'react';
import { Copy, Check } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  language?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ code, language = 'javascript' }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group rounded-lg overflow-hidden border border-cyber-700 bg-cyber-800 my-4">
      <div className="flex items-center justify-between px-4 py-2 bg-cyber-700/50 border-b border-cyber-700">
        <span className="text-xs uppercase font-mono text-cyber-text/60">{language}</span>
        <button
          onClick={handleCopy}
          className="text-cyber-text/60 hover:text-cyber-accent transition-colors"
          title="Copy to clipboard"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      <div className="p-4 overflow-x-auto max-h-64 sm:max-h-96">
        <pre className="text-sm font-mono text-cyber-success/90 whitespace-pre-wrap break-all">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};