import { useState, useRef } from 'react';
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Link,
  Code,
  Quote,
  Eye,
  EyeOff,
  HelpCircle,
} from 'lucide-react';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minLength?: number;
  rows?: number;
}

export default function MarkdownEditor({
  value,
  onChange,
  placeholder = 'Describe your product...',
  minLength = 10,
  rows = 6,
}: MarkdownEditorProps) {
  const [showPreview, setShowPreview] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertMarkdown = (prefix: string, suffix: string = '', placeholder: string = 'text') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end) || placeholder;
    const newText = value.substring(0, start) + prefix + selectedText + suffix + value.substring(end);

    onChange(newText);

    // Set cursor position after insertion
    setTimeout(() => {
      textarea.focus();
      const newPos = start + prefix.length + selectedText.length + suffix.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };

  const handleBold = () => insertMarkdown('**', '**', 'bold text');
  const handleItalic = () => insertMarkdown('*', '*', 'italic text');
  const handleLink = () => insertMarkdown('[', '](https://example.com)', 'link text');
  const handleCode = () => insertMarkdown('`', '`', 'code');
  const handleQuote = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const newText = value.substring(0, lineStart) + '> ' + value.substring(lineStart);
    onChange(newText);
  };
  const handleList = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const newText = value.substring(0, lineStart) + '- ' + value.substring(lineStart);
    onChange(newText);
  };
  const handleOrderedList = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const newText = value.substring(0, lineStart) + '1. ' + value.substring(lineStart);
    onChange(newText);
  };

  // Simple markdown to HTML converter (basic support)
  const renderPreview = (markdown: string) => {
    let html = markdown
      // Bold
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Italic
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      // Links
      .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-purple-600 underline">$1</a>')
      // Code
      .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-1.5 py-0.5 rounded text-sm">$1</code>')
      // Headings
      .replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold mt-3 mb-2">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold mt-4 mb-2">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>')
      // Lists
      .replace(/^\- (.*$)/gim, '<li class="ml-4">$1</li>')
      .replace(/^\d+\. (.*$)/gim, '<li class="ml-4 list-decimal">$1</li>')
      // Blockquotes
      .replace(/^> (.*$)/gim, '<blockquote class="border-l-4 border-purple-500 pl-4 italic text-gray-600">$1</blockquote>')
      // Line breaks
      .replace(/\n/g, '<br>');

    return html;
  };

  const charCount = value.trim().length;
  const isValid = charCount >= minLength;

  return (
    <div className="space-y-2">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 p-2 bg-gray-50 border border-gray-300 rounded-t-lg">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleBold}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Bold (Ctrl+B)"
          >
            <Bold className="w-4 h-4 text-gray-700" />
          </button>
          <button
            type="button"
            onClick={handleItalic}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Italic (Ctrl+I)"
          >
            <Italic className="w-4 h-4 text-gray-700" />
          </button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button
            type="button"
            onClick={handleList}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Bullet List"
          >
            <List className="w-4 h-4 text-gray-700" />
          </button>
          <button
            type="button"
            onClick={handleOrderedList}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4 text-gray-700" />
          </button>
          <div className="w-px h-4 bg-gray-300 mx-1" />
          <button
            type="button"
            onClick={handleLink}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Insert Link"
          >
            <Link className="w-4 h-4 text-gray-700" />
          </button>
          <button
            type="button"
            onClick={handleCode}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Inline Code"
          >
            <Code className="w-4 h-4 text-gray-700" />
          </button>
          <button
            type="button"
            onClick={handleQuote}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Blockquote"
          >
            <Quote className="w-4 h-4 text-gray-700" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHelp(!showHelp)}
            className="p-1.5 hover:bg-gray-200 rounded transition-colors"
            title="Markdown Help"
          >
            <HelpCircle className="w-4 h-4 text-gray-500" />
          </button>
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors"
          >
            {showPreview ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Edit
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                Preview
              </>
            )}
          </button>
        </div>
      </div>

      {/* Help Panel */}
      {showHelp && (
        <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg text-xs space-y-2">
          <p className="font-semibold text-purple-900">Markdown Quick Reference:</p>
          <div className="grid grid-cols-2 gap-2 text-gray-700">
            <div><code className="bg-white px-1 py-0.5 rounded">**bold**</code> → <strong>bold</strong></div>
            <div><code className="bg-white px-1 py-0.5 rounded">*italic*</code> → <em>italic</em></div>
            <div><code className="bg-white px-1 py-0.5 rounded"># Heading</code> → Heading</div>
            <div><code className="bg-white px-1 py-0.5 rounded">- List item</code> → • List item</div>
            <div><code className="bg-white px-1 py-0.5 rounded">[text](url)</code> → Link</div>
            <div><code className="bg-white px-1 py-0.5 rounded">`code`</code> → <code className="bg-gray-100 px-1 rounded">code</code></div>
          </div>
          <p className="text-purple-700 mt-2">
            ✨ Your description will display with rich formatting on the marketplace!
          </p>
        </div>
      )}

      {/* Editor or Preview */}
      {showPreview ? (
        <div className="w-full px-3 py-2 border border-gray-300 rounded-b-lg bg-white min-h-[150px] prose prose-sm max-w-none">
          {value.trim() ? (
            <div dangerouslySetInnerHTML={{ __html: renderPreview(value) }} />
          ) : (
            <p className="text-gray-400 italic">Preview will appear here...</p>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-gray-300 border-t-0 rounded-b-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono"
        />
      )}

      {/* Character Count */}
      <p
        className={`text-xs ${
          isValid ? 'text-emerald-600' : 'text-gray-400'
        }`}
      >
        {charCount}/{minLength >= 120 ? 120 : minLength} characters
        {charCount >= 120 && (
          <span className="ml-1 text-emerald-600 font-semibold">
            ✓ Full 25 points for description!
          </span>
        )}
      </p>

      {!isValid && charCount > 0 && (
        <p className="text-xs text-amber-600">
          {minLength - charCount} more characters needed (minimum {minLength})
        </p>
      )}
    </div>
  );
}
