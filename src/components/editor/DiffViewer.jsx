import { useState, useMemo } from 'react';
import { X, Clock, Plus, Minus, FileText, ArrowLeftRight, Eye, EyeOff } from 'lucide-react';

export default function DiffViewer({ diffData, onClose }) {
  const { version1, version2, diff } = diffData;
  const [viewMode, setViewMode] = useState('split');
  const [showUnchanged, setShowUnchanged] = useState(false);
  const [contextLines, setContextLines] = useState(3);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatVersion = (num) => `v${num}.0`;
  
  const contextualDiff = useMemo(() => {
    if (showUnchanged) return diff;
    
    const result = [];
    let lastChangedIndex = -Infinity;
    
    diff.forEach((line, index) => {
      if (line.type !== 'unchanged') {
        for (let i = Math.max(0, index - contextLines); i < index; i++) {
          if (diff[i].type === 'unchanged' && !result.includes(diff[i])) {
            if (result.length > 0 && result[result.length - 1]._separator !== true) {
              const lastResultIndex = diff.indexOf(result[result.length - 1]);
              if (i - lastResultIndex > 1) {
                result.push({ _separator: true, type: 'separator' });
              }
            }
            result.push(diff[i]);
          }
        }
        result.push(line);
        lastChangedIndex = index;
      } else if (index - lastChangedIndex <= contextLines) {
        result.push(line);
      }
    });
    
    return result;
  }, [diff, showUnchanged, contextLines]);

  const stats = {
    added: diff.filter((d) => d.type === 'added').length,
    removed: diff.filter((d) => d.type === 'removed').length,
    unchanged: diff.filter((d) => d.type === 'unchanged').length,
  };

  const renderUnifiedView = () => (
    <div className="font-mono text-[13px] leading-relaxed">
      {contextualDiff.map((line, index) => {
        if (line.type === 'separator') {
          return (
            <div key={`sep-${index}`} className="flex items-center bg-slate-50 border-y border-slate-200 py-1 px-4">
              <div className="flex-1 text-center text-xs text-slate-400">
                ••• collapsed lines •••
              </div>
            </div>
          );
        }
        
        if (line.type === 'unchanged') {
          return (
            <div key={index} className="flex bg-white border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
              <div className="w-12 px-2 py-1 text-slate-400 text-right border-r border-slate-100 select-none flex-shrink-0 text-xs tabular-nums">
                {line.oldLineNumber || ''}
              </div>
              <div className="w-12 px-2 py-1 text-slate-400 text-right border-r border-slate-100 select-none flex-shrink-0 text-xs tabular-nums">
                {line.newLineNumber || ''}
              </div>
              <div className="w-6 flex-shrink-0 border-r border-slate-100"></div>
              <div className="flex-1 px-4 py-1 text-slate-600 whitespace-pre-wrap">
                {line.content}
              </div>
            </div>
          );
        }

        if (line.type === 'removed') {
          return (
            <div key={index} className="flex bg-red-50/70 border-b border-red-100/50">
              <div className="w-12 px-2 py-1 text-red-500 text-right border-r border-red-100 select-none flex-shrink-0 text-xs bg-red-100/50 tabular-nums font-medium">
                {line.oldLineNumber || ''}
              </div>
              <div className="w-12 px-2 py-1 text-slate-300 text-right border-r border-red-100 select-none flex-shrink-0 text-xs bg-red-100/50">
              </div>
              <div className="w-6 flex-shrink-0 border-r border-red-100 bg-red-100/50 flex items-center justify-center">
                <Minus className="w-3 h-3 text-red-600" />
              </div>
              <div className="flex-1 px-4 py-1 whitespace-pre-wrap text-red-800 bg-red-50/50">
                {line.content}
              </div>
            </div>
          );
        }

        if (line.type === 'added') {
          return (
            <div key={index} className="flex bg-green-50/70 border-b border-green-100/50">
              <div className="w-12 px-2 py-1 text-slate-300 text-right border-r border-green-100 select-none flex-shrink-0 text-xs bg-green-100/50">
              </div>
              <div className="w-12 px-2 py-1 text-green-600 text-right border-r border-green-100 select-none flex-shrink-0 text-xs bg-green-100/50 tabular-nums font-medium">
                {line.newLineNumber || ''}
              </div>
              <div className="w-6 flex-shrink-0 border-r border-green-100 bg-green-100/50 flex items-center justify-center">
                <Plus className="w-3 h-3 text-green-600" />
              </div>
              <div className="flex-1 px-4 py-1 whitespace-pre-wrap text-green-800 bg-green-50/50">
                {line.content}
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );

  const renderSideBySideView = () => {
    const leftLines = [];
    const rightLines = [];

    contextualDiff.forEach((line) => {
      if (line.type === 'separator') {
        leftLines.push({ ...line });
        rightLines.push({ ...line });
      } else if (line.type === 'unchanged') {
        leftLines.push({ ...line, type: 'unchanged' });
        rightLines.push({ ...line, type: 'unchanged' });
      } else if (line.type === 'removed') {
        leftLines.push({ ...line, type: 'removed' });
        rightLines.push({ content: '', type: 'empty' });
      } else if (line.type === 'added') {
        leftLines.push({ content: '', type: 'empty' });
        rightLines.push({ ...line, type: 'added' });
      }
    });

    const renderLine = (line, idx, side) => {
      if (line.type === 'separator') {
        return (
          <div key={`sep-${idx}`} className="flex items-center bg-slate-50 border-y border-slate-200 py-1 px-4">
            <div className="flex-1 text-center text-xs text-slate-400">
              •••
            </div>
          </div>
        );
      }
      
      const lineNum = side === 'left' ? line.oldLineNumber : line.newLineNumber;
      
      return (
        <div 
          key={idx} 
          className={`flex border-b text-[13px] ${
            line.type === 'removed' ? 'bg-red-50/70' : 
            line.type === 'added' ? 'bg-green-50/70' :
            line.type === 'empty' ? 'bg-slate-50/50' : 'bg-white hover:bg-slate-50/50'
          }`}
        >
          <div className={`w-10 px-2 py-1 text-right border-r select-none flex-shrink-0 text-xs tabular-nums ${
            line.type === 'removed' ? 'bg-red-100/70 text-red-500 border-red-200' : 
            line.type === 'added' ? 'bg-green-100/70 text-green-600 border-green-200' :
            line.type === 'empty' ? 'bg-slate-100/50 text-slate-300 border-slate-200' : 
            'bg-slate-50/50 text-slate-400 border-slate-100'
          }`}>
            {lineNum || ''}
          </div>
          <div className={`flex-1 px-3 py-1 whitespace-pre-wrap font-mono ${
            line.type === 'removed' ? 'text-red-800' : 
            line.type === 'added' ? 'text-green-800' :
            line.type === 'empty' ? 'text-slate-300' : 'text-slate-700'
          }`}>
            {line.content || (line.type === 'empty' ? '' : '')}
          </div>
        </div>
      );
    };

    return (
      <div className="flex font-mono">
        <div className="flex-1 border-r border-slate-300">
          <div className="bg-gradient-to-r from-red-100 to-red-50 px-4 py-2.5 border-b border-red-200 text-red-800 font-semibold text-sm sticky top-0 z-10">
            <div className="flex items-center gap-2">
              <Minus className="w-4 h-4" />
              {formatVersion(version1.versionNumber)} - Previous
            </div>
          </div>
          {leftLines.map((line, idx) => renderLine(line, idx, 'left'))}
        </div>
        <div className="flex-1">
          <div className="bg-gradient-to-r from-green-50 to-green-100 px-4 py-2.5 border-b border-green-200 text-green-800 font-semibold text-sm sticky top-0 z-10">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              {formatVersion(version2.versionNumber)} - Current
            </div>
          </div>
          {rightLines.map((line, idx) => renderLine(line, idx, 'right'))}
        </div>
      </div>
    );
  };

  return (
    <div className="w-[700px] bg-white border-l border-slate-200 flex flex-col shadow-xl max-h-full">
      <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-teal-50 to-slate-50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-teal-600" />
            <h3 className="font-semibold text-slate-800">Track Changes</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg shadow-sm">
              <span className="text-sm font-medium text-slate-600">{formatVersion(version1.versionNumber)}</span>
              <span className="text-slate-400">→</span>
              <span className="text-sm font-medium text-slate-600">{formatVersion(version2.versionNumber)}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-100 rounded-lg">
              <Plus className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-700">{stats.added} added</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-red-100 rounded-lg">
              <Minus className="w-4 h-4 text-red-600" />
              <span className="text-sm font-medium text-red-700">{stats.removed} removed</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('unified')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              viewMode === 'unified' 
                ? 'bg-teal-600 text-white' 
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Unified View
          </button>
          <button
            onClick={() => setViewMode('split')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              viewMode === 'split' 
                ? 'bg-teal-600 text-white' 
                : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            Side by Side
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={showUnchanged}
            onChange={(e) => setShowUnchanged(e.target.checked)}
            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          Show unchanged lines
        </label>
      </div>

      <div className="flex-1 overflow-auto">
        {stats.added === 0 && stats.removed === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <FileText className="w-12 h-12 mb-2 text-slate-300" />
            <p>No changes between these versions</p>
          </div>
        ) : viewMode === 'unified' ? (
          renderUnifiedView()
        ) : (
          renderSideBySideView()
        )}
      </div>

      <div className="p-3 border-t border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span><strong>{formatVersion(version1.versionNumber)}:</strong> {formatDate(version1.createdAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span><strong>{formatVersion(version2.versionNumber)}:</strong> {formatDate(version2.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
