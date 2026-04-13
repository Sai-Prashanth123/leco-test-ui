import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Typo from 'typo-js';

const SpellCheckTextarea = ({ 
  value, 
  onChange, 
  placeholder = '', 
  className = '',
  rows = 8,
  disabled = false,
  name = '',
  whitelistWords = [],
  enableGhostText = true
}) => {
  const [dictionary, setDictionary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [misspelledWords, setMisspelledWords] = useState([]);
  const [suggestions, setSuggestions] = useState({ word: '', list: [], position: null, wordInfo: null });
  const [ghostText, setGhostText] = useState('');
  const [isLoadingGhost, setIsLoadingGhost] = useState(false);
  const [customDictionary, setCustomDictionary] = useState(() => {
    const saved = localStorage.getItem('spellcheck-custom-words');
    return saved ? JSON.parse(saved) : [];
  });
  
  const textareaRef = useRef(null);
  const overlayRef = useRef(null);
  const mirrorRef = useRef(null);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);
  const ghostDebounceRef = useRef(null);

  useEffect(() => {
    const loadDictionary = async () => {
      try {
        const typo = new Typo('en_US', null, null, {
          dictionaryPath: 'https://cdn.jsdelivr.net/gh/cfinke/Typo.js@master/typo/dictionaries'
        });
        
        await new Promise((resolve) => {
          const checkLoaded = setInterval(() => {
            if (typo.loaded) {
              clearInterval(checkLoaded);
              resolve();
            }
          }, 100);
          setTimeout(() => {
            clearInterval(checkLoaded);
            resolve();
          }, 5000);
        });
        
        setDictionary(typo);
      } catch (error) {
        console.error('Failed to load spell-check dictionary:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadDictionary();
  }, []);

  const legalTerms = useMemo(() => new Set([
    'plaintiff', 'defendant', 'tort', 'negligence', 'liability', 'damages',
    'deposition', 'interrogatories', 'subpoena', 'affidavit', 'stipulation',
    'adjudicate', 'arbitration', 'mediation', 'litigation', 'jurisdiction',
    'indemnify', 'indemnification', 'settlement', 'compensatory', 'punitive',
    'tortfeasor', 'proximate', 'causation', 'breach', 'fiduciary', 'malpractice',
    'whiplash', 'herniation', 'contusion', 'laceration', 'fracture', 'sprain',
    'concussion', 'prognosis', 'diagnosis', 'rehabilitation', 'physiotherapy',
    'chiropractor', 'orthopedic', 'neurologist', 'radiology', 'mri', 'ct',
    'subrogation', 'deductible', 'copay', 'claimant', 'insurer', 'adjuster',
    'hi', 'im', 'i'
  ]), []);

  const whitelistSet = useMemo(() => {
    const words = new Set();
    whitelistWords.forEach(phrase => {
      if (phrase) {
        phrase.split(/\s+/).forEach(word => {
          const clean = word.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
          if (clean.length > 1) words.add(clean);
        });
      }
    });
    return words;
  }, [whitelistWords]);

  const isWordValid = useCallback((word, originalWord) => {
    if (!dictionary) return true;
    const cleanWord = word.toLowerCase().replace(/['']/g, "'");
    
    if (cleanWord.length < 2) return true;
    if (/^\d+$/.test(cleanWord)) return true;
    if (/^[A-Z]/.test(originalWord) && originalWord.length > 1) return true;
    if (legalTerms.has(cleanWord)) return true;
    if (customDictionary.includes(cleanWord)) return true;
    if (whitelistSet.has(cleanWord)) return true;
    
    return dictionary.check(word) || dictionary.check(cleanWord);
  }, [dictionary, legalTerms, customDictionary, whitelistSet]);

  const checkSpelling = useCallback((text) => {
    if (!dictionary || !text) {
      setMisspelledWords([]);
      return;
    }

    const words = [];
    const regex = /\b([a-zA-Z'']+)\b/g;
    let match;
    
    while ((match = regex.exec(text)) !== null) {
      const word = match[1];
      if (!isWordValid(word, word)) {
        words.push({
          word,
          start: match.index,
          end: match.index + word.length
        });
      }
    }
    
    setMisspelledWords(words);
  }, [dictionary, isWordValid]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      checkSpelling(value);
    }, 300);
    
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [value, checkSpelling]);

  const fetchGhostText = useCallback(async (text) => {
    if (!enableGhostText || !text || text.length < 10 || isLoadingGhost) return;
    
    const lastChar = text[text.length - 1];
    if (lastChar !== ' ' && lastChar !== '.' && lastChar !== ',') return;
    
    setIsLoadingGhost(true);
    try {
      const response = await fetch('/api/ai/autocomplete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(-200), maxTokens: 20 })
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.suggestion && data.suggestion.trim()) {
          let suggestion = data.suggestion.trim();
          if (lastChar !== ' ' && !suggestion.startsWith(' ')) {
            suggestion = ' ' + suggestion;
          }
          setGhostText(suggestion);
        }
      }
    } catch (error) {
      console.log('Ghost text fetch error:', error);
    } finally {
      setIsLoadingGhost(false);
    }
  }, [enableGhostText, isLoadingGhost]);

  useEffect(() => {
    if (ghostDebounceRef.current) {
      clearTimeout(ghostDebounceRef.current);
    }
    
    setGhostText('');
    
    if (enableGhostText && value && value.length > 10) {
      ghostDebounceRef.current = setTimeout(() => {
        fetchGhostText(value);
      }, 800);
    }
    
    return () => {
      if (ghostDebounceRef.current) {
        clearTimeout(ghostDebounceRef.current);
      }
    };
  }, [value, enableGhostText, fetchGhostText]);

  const getSuggestions = useCallback((word) => {
    if (!dictionary) return [];
    try {
      return dictionary.suggest(word).slice(0, 5);
    } catch {
      return [];
    }
  }, [dictionary]);

  const getWordAtPosition = useCallback((text, position) => {
    if (!text || position < 0) return null;
    
    let start = position;
    while (start > 0 && /[a-zA-Z'']/.test(text[start - 1])) {
      start--;
    }
    
    let end = position;
    while (end < text.length && /[a-zA-Z'']/.test(text[end])) {
      end++;
    }
    
    if (start === end) return null;
    
    const word = text.slice(start, end);
    return { word, start, end };
  }, []);

  const getCaretCoordinates = useCallback((position) => {
    if (!textareaRef.current || !mirrorRef.current) return { top: 40, left: 10 };
    
    const textarea = textareaRef.current;
    const mirror = mirrorRef.current;
    
    const style = window.getComputedStyle(textarea);
    mirror.style.width = style.width;
    mirror.style.font = style.font;
    mirror.style.fontSize = style.fontSize;
    mirror.style.fontFamily = style.fontFamily;
    mirror.style.letterSpacing = style.letterSpacing;
    mirror.style.wordSpacing = style.wordSpacing;
    mirror.style.padding = style.padding;
    mirror.style.border = style.border;
    mirror.style.boxSizing = style.boxSizing;
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordWrap = 'break-word';
    mirror.style.overflow = 'hidden';
    mirror.style.lineHeight = style.lineHeight;
    
    const textBeforeCaret = value.substring(0, position);
    mirror.textContent = textBeforeCaret;
    
    const span = document.createElement('span');
    span.textContent = value.substring(position) || '.';
    mirror.appendChild(span);
    
    const coords = {
      top: span.offsetTop - textarea.scrollTop + 24,
      left: Math.min(span.offsetLeft, textarea.offsetWidth - 220)
    };
    
    mirror.textContent = '';
    
    return coords;
  }, [value]);

  const handleTextareaClick = useCallback((e) => {
    const textarea = e.target;
    const position = textarea.selectionStart;
    
    const wordInfo = getWordAtPosition(value, position);
    if (!wordInfo) {
      setSuggestions({ word: '', list: [], position: null, wordInfo: null });
      return;
    }
    
    const misspelled = misspelledWords.find(
      m => m.start === wordInfo.start && m.end === wordInfo.end
    );
    
    if (misspelled) {
      const suggestionList = getSuggestions(misspelled.word);
      const coords = getCaretCoordinates(misspelled.start);
      
      setSuggestions({
        word: misspelled.word,
        list: suggestionList,
        position: coords,
        wordInfo: misspelled
      });
    } else {
      setSuggestions({ word: '', list: [], position: null, wordInfo: null });
    }
  }, [value, misspelledWords, getWordAtPosition, getSuggestions, getCaretCoordinates]);

  const applySuggestion = (suggestion) => {
    const { wordInfo } = suggestions;
    if (!wordInfo) return;
    
    const newValue = value.slice(0, wordInfo.start) + suggestion + value.slice(wordInfo.end);
    onChange({ target: { name, value: newValue } });
    setSuggestions({ word: '', list: [], position: null, wordInfo: null });
    
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = wordInfo.start + suggestion.length;
        textareaRef.current.setSelectionRange(newPosition, newPosition);
        textareaRef.current.focus();
      }
    }, 0);
  };

  const addToCustomDictionary = () => {
    const word = suggestions.word.toLowerCase();
    const updated = [...customDictionary, word];
    setCustomDictionary(updated);
    localStorage.setItem('spellcheck-custom-words', JSON.stringify(updated));
    setSuggestions({ word: '', list: [], position: null, wordInfo: null });
    checkSpelling(value);
  };

  const handleTextareaChange = (e) => {
    onChange(e);
    setSuggestions({ word: '', list: [], position: null, wordInfo: null });
    setGhostText('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setSuggestions({ word: '', list: [], position: null, wordInfo: null });
      setGhostText('');
    }
    
    if (e.key === 'Tab' && ghostText) {
      e.preventDefault();
      const trimmedGhost = ghostText.trimEnd();
      const newValue = value + trimmedGhost;
      onChange({ target: { name, value: newValue } });
      setGhostText('');
      
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.setSelectionRange(newValue.length, newValue.length);
          textareaRef.current.focus();
        }
      }, 0);
    }
  };

  const syncScroll = () => {
    if (overlayRef.current && textareaRef.current) {
      overlayRef.current.scrollTop = textareaRef.current.scrollTop;
      overlayRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const renderHighlightedText = () => {
    const textToRender = value || '';
    
    if (misspelledWords.length === 0) {
      return <span>{textToRender}</span>;
    }

    const parts = [];
    let lastIndex = 0;

    const sortedWords = [...misspelledWords].sort((a, b) => a.start - b.start);

    sortedWords.forEach((misspelled, idx) => {
      if (misspelled.start > lastIndex) {
        parts.push(
          <span key={`text-${idx}`}>
            {textToRender.slice(lastIndex, misspelled.start)}
          </span>
        );
      }
      
      parts.push(
        <span
          key={`word-${idx}`}
          style={{
            textDecoration: 'underline',
            textDecorationStyle: 'wavy',
            textDecorationColor: '#ef4444',
            textUnderlineOffset: '3px'
          }}
        >
          {misspelled.word}
        </span>
      );
      
      lastIndex = misspelled.end;
    });

    if (lastIndex < textToRender.length) {
      parts.push(
        <span key="text-end">
          {textToRender.slice(lastIndex)}
        </span>
      );
    }

    return parts;
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        ref={mirrorRef}
        className="absolute overflow-hidden"
        style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          visibility: 'hidden', 
          pointerEvents: 'none',
          whiteSpace: 'pre-wrap',
          wordWrap: 'break-word'
        }}
        aria-hidden="true"
      />
      
      <div className="relative">
        <div
          ref={overlayRef}
          className="absolute inset-0 overflow-hidden whitespace-pre-wrap break-words p-3 pointer-events-none"
          style={{ 
            lineHeight: '1.5',
            fontFamily: 'inherit',
            fontSize: '16px',
            color: '#1e293b',
            background: 'transparent',//before background saves white background
            zIndex: 1
          }}
          aria-hidden="true"
        >
          {renderHighlightedText()}
          {ghostText && (
            <span className="text-slate-400 opacity-50">{ghostText}</span>
          )}
        </div>
        
        <textarea
          ref={textareaRef}
          name={name}
          value={value}
          onChange={handleTextareaChange}
          onClick={handleTextareaClick}
          onKeyDown={handleKeyDown}
          onScroll={syncScroll}
          onBlur={() => setTimeout(() => setSuggestions({ word: '', list: [], position: null, wordInfo: null }), 200)}
          placeholder={placeholder}
          rows={rows}
          disabled={disabled}
          spellCheck={false}
          className={`relative w-full p-3 resize-none focus:outline-none ${className}`}
          style={{ 
            lineHeight: '1.5',
            fontFamily: 'inherit',
            fontSize: '16px',
            caretColor: '#1e293b',
            color: '#1e293b',//before here transparent color is mentioned
            background: 'transparent',
            zIndex: 2
          }}
        />
      </div>

      {suggestions.position && (suggestions.list.length > 0 || suggestions.word) && (
        <div
          className="absolute z-50 bg-white border border-slate-200 rounded-lg shadow-xl py-1 min-w-[200px] max-w-[300px]"
          style={{
            top: suggestions.position.top,
            left: suggestions.position.left
          }}
        >
          <div className="px-3 py-2 text-xs text-slate-500 border-b border-slate-100 bg-slate-50 rounded-t-lg">
            <span className="font-medium text-red-600">"{suggestions.word}"</span> - Click to replace
          </div>
          {suggestions.list.length > 0 ? (
            suggestions.list.map((suggestion, idx) => (
              <button
                key={idx}
                onMouseDown={(e) => {
                  e.preventDefault();
                  applySuggestion(suggestion);
                }}
                className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
                {suggestion}
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-sm text-slate-500 italic">
              No suggestions available
            </div>
          )}
          <div className="border-t border-slate-100 mt-1">
            <button
              onMouseDown={(e) => {
                e.preventDefault();
                addToCustomDictionary();
              }}
              className="w-full px-3 py-2 text-left text-xs text-slate-500 hover:bg-green-50 hover:text-green-700 transition-colors flex items-center gap-2"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add "{suggestions.word}" to dictionary
            </button>
          </div>
        </div>
      )}

      <div className="absolute top-2 right-2 flex items-center gap-2">
        {isLoading && (
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading...
          </div>
        )}

        {isLoadingGhost && (
          <div className="flex items-center gap-1 text-xs text-teal-400">
            <svg className="w-3 h-3 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            AI thinking...
          </div>
        )}

        {!isLoading && misspelledWords.length > 0 && (
          <div className="text-xs text-amber-600 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {misspelledWords.length} spelling {misspelledWords.length === 1 ? 'issue' : 'issues'}
          </div>
        )}
      </div>

      {ghostText && (
        <div className="absolute bottom-2 left-3 text-xs text-slate-400 flex items-center gap-1 bg-white/80 px-2 py-1 rounded">
          <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-mono border border-slate-200">Tab</kbd>
          <span>to accept suggestion</span>
        </div>
      )}
    </div>
  );
};

export default SpellCheckTextarea;
