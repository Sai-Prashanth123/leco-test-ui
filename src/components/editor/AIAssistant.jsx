import { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, Loader2, Pencil, Trash2, ArrowDownToLine, Check } from 'lucide-react';
import { caseService } from '../../services/caseService';

export default function AIAssistant({ selectedText, position, onClose, onInsertBelow, onReplace, editor }) {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showResponse, setShowResponse] = useState(false);
  const [activePrompt, setActivePrompt] = useState('');
  const inputRef = useRef(null);
  const popupRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    if (popupRef.current) {
      const rect = popupRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      
      if (rect.bottom > viewportHeight - 20) {
        popupRef.current.style.top = 'auto';
        popupRef.current.style.bottom = '20px';
      }
      
      if (rect.right > viewportWidth - 20) {
        popupRef.current.style.left = `${viewportWidth - rect.width - 20}px`;
      }
      
      if (rect.left < 20) {
        popupRef.current.style.left = '20px';
      }
    }
  }, [position, showResponse]);

  const handleSubmit = async (promptText) => {
    const textToUse = promptText || query;
    if (!textToUse.trim() || loading) return;

    setActivePrompt(textToUse);
    setLoading(true);
    setError('');
    setShowResponse(true);

    try {
      const result = await caseService.askAIAssistant(selectedText, textToUse);
      setResponse(result);
    } catch (err) {
      setError('Failed to get AI response. Please try again.');
      console.error('AI error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSubmit();
  };

  const handleInsertBelow = () => {
    if (response && onInsertBelow) {
      onInsertBelow(response);
      onClose();
    }
  };

  const handleReplace = () => {
    if (response && onReplace) {
      onReplace(response);
      onClose();
    }
  };

  const handleRefine = () => {
    setQuery('');
    setResponse('');
    setShowResponse(false);
    setActivePrompt('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleDiscard = () => {
    setResponse('');
    setShowResponse(false);
    setActivePrompt('');
    setQuery('');
  };

  const quickPrompts = [
    { label: 'Rewrite', prompt: 'Rewrite this text to be clearer and more professional' },
    { label: 'Summarize', prompt: 'Summarize this text concisely' },
    { label: 'Expand', prompt: 'Expand this text with more details' },
    { label: 'Fix grammar', prompt: 'Fix any grammar or spelling errors in this text' },
    { label: 'Make formal', prompt: 'Make this text more formal and professional for a legal document' },
  ];

  const calculatePosition = () => {
    const style = {
      position: 'fixed',
      zIndex: 9999,
    };
    
    const popupWidth = 420;
    const popupHeight = showResponse ? 350 : 200;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let top = position.top;
    let left = position.left;
    
    if (left + popupWidth > viewportWidth - 20) {
      left = viewportWidth - popupWidth - 20;
    }
    if (left < 20) {
      left = 20;
    }
    
    if (top + popupHeight > viewportHeight - 20) {
      top = viewportHeight - popupHeight - 20;
    }
    if (top < 80) {
      top = 80;
    }
    
    style.top = `${top}px`;
    style.left = `${left}px`;
    
    return style;
  };

  if (showResponse) {
    return (
      <div
        ref={popupRef}
        className="bg-white rounded-xl shadow-2xl border border-slate-200 w-[420px] overflow-hidden"
        style={calculatePosition()}
      >
        <div className="bg-purple-50 border-l-4 border-purple-400 p-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-800 leading-relaxed line-clamp-3">
                {selectedText}
              </p>
            </div>
          </div>
        </div>

        <div className="border-b border-slate-100 px-4 py-2 bg-slate-50">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Pencil className="w-3.5 h-3.5" />
            <span className="truncate">{activePrompt}</span>
          </div>
        </div>

        {loading ? (
          <div className="p-6 flex items-center justify-center">
            <div className="flex items-center gap-3">
              <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
              <span className="text-sm text-slate-600">Generating response...</span>
            </div>
          </div>
        ) : error ? (
          <div className="p-4">
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        ) : (
          <>
            <div className="p-4">
              <div className="flex items-center justify-end mb-2">
                <button
                  onClick={handleDiscard}
                  className="flex items-center gap-1.5 px-2 py-1 text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Discard
                </button>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-4 max-h-40 overflow-auto">
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{response}</p>
              </div>
            </div>

            <div className="px-4 pb-4 flex items-center justify-between">
              <button
                onClick={handleRefine}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Refine Prompt
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleInsertBelow}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  Insert Below
                </button>
                <button
                  onClick={handleReplace}
                  className="flex items-center gap-1.5 px-3 py-2 text-sm bg-purple-600 text-white hover:bg-purple-700 rounded-lg transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  Replace
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      ref={popupRef}
      className="bg-white rounded-xl shadow-2xl border border-slate-200 w-[420px] overflow-hidden"
      style={calculatePosition()}
    >
      <div className="p-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          <span className="font-medium text-slate-800">Ask AI Assistant</span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-4 h-4 text-slate-500" />
        </button>
      </div>

      <div className="p-4">
        {selectedText && (
          <div className="mb-4 p-3 bg-teal-50 rounded-lg border-l-4 border-teal-400">
            <p className="text-xs text-teal-600 font-medium mb-1">Selected text:</p>
            <p className="text-sm text-slate-700 line-clamp-2">{selectedText}</p>
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-4">
          {quickPrompts.map((qp) => (
            <button
              key={qp.label}
              onClick={() => handleSubmit(qp.prompt)}
              className="px-3 py-1.5 text-sm bg-slate-100 hover:bg-slate-200 rounded-full text-slate-700 transition-colors"
            >
              {qp.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleFormSubmit} className="relative">
          <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-transparent">
            <div className="flex items-center pl-3">
              <Pencil className="w-4 h-4 text-slate-400" />
            </div>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rewrite by..."
              className="flex-1 px-3 py-2.5 text-sm focus:outline-none"
              disabled={loading}
            />
            <div className="flex items-center gap-1 pr-2">
              <button
                type="submit"
                disabled={!query.trim() || loading}
                className="p-1.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
