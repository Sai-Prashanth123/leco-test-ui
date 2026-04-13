import { useState, useEffect, useRef, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Underline } from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { FontFamily } from '@tiptap/extension-font-family';
import { TextAlign } from '@tiptap/extension-text-align';
import { Highlight } from '@tiptap/extension-highlight';
import { Link } from '@tiptap/extension-link';
import { Subscript } from '@tiptap/extension-subscript';
import { Superscript } from '@tiptap/extension-superscript';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { Image } from '@tiptap/extension-image';
import CharacterCount from '@tiptap/extension-character-count';
import { caseService } from '../services/caseService';
import EditorToolbar from './editor/EditorToolbar';
import VersionPanel from './editor/VersionPanel';
import AIAssistant from './editor/AIAssistant';
import { FontSize } from './editor/FontSize';
import { 
  X, 
  Save, 
  Clock, 
  Download, 
  Copy, 
  FileDown,
  Sparkles,
  Loader2,
  Maximize2,
  Minimize2,
  Upload,
  FileUp,
  ChevronDown
} from 'lucide-react';

export default function DocumentEditor({ 
  caseId, 
  draft, 
  onClose, 
  onSaved,
  onDraftUpdated 
}) {
  const [draftName, setDraftName] = useState(draft?.draftName || 'New Draft');
  const [currentVersion, setCurrentVersion] = useState(draft?.version || null);
  const [saving, setSaving] = useState(false);
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [message, setMessage] = useState('');
  const [showSaveAsModal, setShowSaveAsModal] = useState(false);
  const [newDraftName, setNewDraftName] = useState('');
  const [initialContent, setInitialContent] = useState('');
  const [aiPopup, setAiPopup] = useState(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [showSaveDropdown, setShowSaveDropdown] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const editorContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const saveDropdownRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        link: false,
        underline: false,
      }),
      Underline,
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Highlight.configure({
        multicolor: true,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-teal-600 underline hover:text-teal-800',
        },
      }),
      Subscript,
      Superscript,
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'border-collapse border border-slate-300',
        },
      }),
      TableRow,
      TableCell.configure({
        HTMLAttributes: {
          class: 'border border-slate-300 p-2',
        },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          class: 'border border-slate-300 p-2 bg-slate-100 font-bold',
        },
      }),
      Image.configure({
        inline: true,
        allowBase64: true,
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded-lg my-4',
        },
      }),
      CharacterCount,
    ],
    content: draft?.content || '<p>Start typing your demand draft content...</p>',
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      setHasChanges(html !== initialContent);
    },
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none focus:outline-none min-h-[600px]',
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer?.files?.length) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            event.preventDefault();
            handleImageUpload(file);
            return true;
          }
        }
        return false;
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (items) {
          for (const item of items) {
            if (item.type.startsWith('image/')) {
              event.preventDefault();
              const file = item.getAsFile();
              if (file) handleImageUpload(file);
              return true;
            }
          }
        }
        return false;
      },
    },
  });

  useEffect(() => {
    const loadDraftContent = async () => {
      if (!draft?.id || !editor) return;
      
      const contentIsValid = draft.content && draft.content.trim() && draft.content.trim() !== '<p></p>';
      
      if (contentIsValid) {
        setInitialContent(draft.content);
        editor.commands.setContent(draft.content);
        return;
      }
      
      setLoadingContent(true);
      setMessage('Loading document content...');
      
      try {
        const fullDraft = await caseService.getDraft(caseId, draft.id);
        const fetchedContentValid = fullDraft?.content && fullDraft.content.trim() && fullDraft.content.trim() !== '<p></p>';
        
        if (fetchedContentValid) {
          setInitialContent(fullDraft.content);
          editor.commands.setContent(fullDraft.content);
          setMessage('');
        } else if (fullDraft?.filePath) {
          const fallbackContent = '<p>Document content could not be loaded automatically.</p>';
          setInitialContent(fallbackContent);
          editor.commands.setContent(fallbackContent);
          setMessage('Document content could not be loaded. Try importing the document using the Import button.');
        } else {
          const defaultContent = '<p>Start typing your demand draft content...</p>';
          setInitialContent(defaultContent);
          editor.commands.setContent(defaultContent);
          setMessage('');
        }
      } catch (err) {
        console.error('Failed to load draft content:', err);
        const errorContent = '<p>Failed to load content. Please try again or import the document.</p>';
        setInitialContent(errorContent);
        editor.commands.setContent(errorContent);
        setMessage('Failed to load document content. Try importing the document using the Import button.');
      } finally {
        setLoadingContent(false);
      }
    };
    
    loadDraftContent();
  }, [draft?.id, draft?.content, editor, caseId]);

  useEffect(() => {
    if (draft?.id) {
      setDraftName(draft.draftName || 'New Draft');
      const versionDisplay = draft.currentVersionNumber 
        ? `v${draft.currentVersionNumber}` 
        : draft.version || null;
      setCurrentVersion(versionDisplay);
    }
  }, [draft?.id, draft?.draftName, draft?.version, draft?.currentVersionNumber]);

  // #8 — Ctrl+S to save + #1 — unsaved guard on beforeunload
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isFullScreen) {
        setIsFullScreen(false);
      }
      if (e.key === 'F11') {
        e.preventDefault();
        setIsFullScreen(!isFullScreen);
      }
      // Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (hasChanges && !saving) {
          handleSave();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isFullScreen, hasChanges, saving]);

  // #1 — Warn browser tab close when unsaved
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasChanges]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (saveDropdownRef.current && !saveDropdownRef.current.contains(e.target)) {
        setShowSaveDropdown(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleImageUpload = async (file) => {
    if (!file || !editor) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result;
      if (base64) {
        editor.chain().focus().setImage({ src: base64 }).run();
        setHasChanges(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDocumentImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setImporting(true);
    setMessage('');
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await caseService.convertDocumentToHtml(formData);
      
      if (response.success && response.html && editor) {
        editor.commands.setContent(response.html);
        setHasChanges(true);
        setMessage('Document imported successfully');
      } else {
        setMessage(response.message || 'Failed to import document');
      }
    } catch (err) {
      console.error('Import error:', err);
      setMessage('Failed to import document');
    } finally {
      setImporting(false);
      setTimeout(() => setMessage(''), 3000);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSave = async () => {
    if (!draft?.id || !editor) return;
    
    setSaving(true);
    setMessage('');
    
    try {
      const content = editor.getHTML();
      const response = await caseService.saveDraft(caseId, draft.id, content, 'Manual edit');
      if (response.success !== false) {
        const updatedDraft = response.data || response;
        setMessage('Draft saved successfully');
        setHasChanges(false);
        setInitialContent(content);
        const newVersion = updatedDraft.currentVersionNumber 
          ? `v${updatedDraft.currentVersionNumber}` 
          : updatedDraft.version;
        if (newVersion) {
          setCurrentVersion(newVersion);
        }
        if (onDraftUpdated) onDraftUpdated(updatedDraft);
      } else {
        setMessage('Failed to save draft');
      }
    } catch (err) {
      console.error('Save error:', err);
      setMessage('Failed to save draft');
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleSaveAs = async () => {
    if (!draft?.id || !newDraftName.trim() || !editor) return;
    
    setSaving(true);
    setMessage('');
    
    try {
      const content = editor.getHTML();
      const response = await caseService.saveAsDraft(caseId, draft.id, newDraftName, content);
      if (response.success !== false) {
        setMessage('Saved as new draft');
        setShowSaveAsModal(false);
        setNewDraftName('');
        if (onSaved) onSaved(response.data || response);
      } else {
        setMessage('Failed to save as new draft');
      }
    } catch (err) {
      console.error('Save as error:', err);
      setMessage('Failed to save as new draft');
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleDownloadText = async () => {
    if (!draft?.id || !editor) return;
    
    try {
      const content = editor.getText();
      const blob = new Blob([content], { type: 'text/plain' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${draftName}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
      setMessage('Failed to download draft');
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleDownloadDocx = async () => {
    if (!draft?.id || !editor) return;
    
    setSaving(true);
    setMessage('Generating Word document...');
    
    try {
      const content = editor.getHTML();
      await caseService.saveDraft(caseId, draft.id, content, 'Auto-save before download');
      
      const blob = await caseService.downloadDraftAsDocx(caseId, draft.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${draftName}.docx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setMessage('Downloaded as Word document');
      setHasChanges(false);
    } catch (err) {
      console.error('Download DOCX error:', err);
      setMessage('Failed to download as Word document');
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleDownloadHtml = async () => {
    if (!draft?.id || !editor) return;
    
    try {
      const content = editor.getHTML();
      const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${draftName}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.6; }
    h1 { font-size: 24px; margin-bottom: 16px; }
    h2 { font-size: 20px; margin-bottom: 12px; }
    h3 { font-size: 18px; margin-bottom: 10px; }
    p { margin-bottom: 12px; }
    table { border-collapse: collapse; width: 100%; margin: 16px 0; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #f5f5f5; }
    img { max-width: 100%; height: auto; }
    ul, ol { margin-bottom: 12px; padding-left: 24px; }
    blockquote { border-left: 4px solid #ddd; margin: 16px 0; padding-left: 16px; color: #666; }
  </style>
</head>
<body>
${content}
</body>
</html>`;
      
      const blob = new Blob([fullHtml], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${draftName}.html`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setMessage('Downloaded as HTML');
    } catch (err) {
      console.error('Download HTML error:', err);
      setMessage('Failed to download as HTML');
    }
    setTimeout(() => setMessage(''), 3000);
  };

  const handleRestoreVersion = async (restoredDraft) => {
    if (restoredDraft?.content && editor) {
      editor.commands.setContent(restoredDraft.content);
      setInitialContent(restoredDraft.content);
      setHasChanges(false);
      setMessage('Version restored');
      const newVersion = restoredDraft.currentVersionNumber 
        ? `v${restoredDraft.currentVersionNumber}` 
        : restoredDraft.version;
      if (newVersion) {
        setCurrentVersion(newVersion);
      }
      if (onDraftUpdated) onDraftUpdated(restoredDraft);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleMouseUp = useCallback(() => {
    if (!editor) return;

    const selection = window.getSelection();
    const selectedText = selection?.toString().trim();

    if (selectedText && selectedText.length > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      setAiPopup({
        text: selectedText,
        position: {
          top: rect.bottom + window.scrollY + 10,
          left: rect.left + window.scrollX,
        },
      });
    } else {
      setAiPopup(null);
    }
  }, [editor]);

  const handleAIInsertBelow = (newText) => {
    if (!editor) return;
    editor.chain().focus().insertContent(`<p>${newText}</p>`).run();
    setHasChanges(true);
  };

  const handleAIReplace = (newText) => {
    if (!editor) return;
    editor.chain().focus().deleteSelection().insertContent(newText).run();
    setHasChanges(true);
  };

  return (
    <div className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center ${isFullScreen ? 'p-0' : 'p-4'}`}>
      <div className={`bg-white shadow-2xl flex flex-col transition-all duration-300 ${
        isFullScreen 
          ? 'w-full h-full rounded-none' 
          : 'rounded-2xl w-full max-w-7xl h-[95vh]'
      }`}>
        <div className={`flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-teal-50/50 ${
          isFullScreen ? '' : 'rounded-t-2xl'
        }`}>
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">{draftName}</h2>
              <p className="text-sm text-slate-500">
                {currentVersion && `Version ${currentVersion}`}
                {hasChanges && <span className="text-amber-600 ml-2">• Unsaved changes</span>}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx,.doc,.pdf,.html,.htm"
              onChange={handleDocumentImport}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
              className="px-3 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 flex items-center gap-2 text-sm font-medium transition-colors disabled:opacity-50"
              title="Import Document"
            >
              {importing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileUp className="w-4 h-4" />
              )}
              Import
            </button>
            
            <button
              onClick={() => setShowVersionHistory(!showVersionHistory)}
              className={`px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors ${
                showVersionHistory 
                  ? 'bg-teal-100 text-teal-700' 
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
              title="Version History"
            >
              <Clock className="w-4 h-4" />
              History
            </button>
            
            <div className="relative group">
              <button
                className="px-3 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 flex items-center gap-2 text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              <div className="absolute right-0 mt-1 w-52 bg-white border border-slate-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                <button
                  onClick={handleDownloadDocx}
                  className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 rounded-t-lg"
                >
                  <FileDown className="w-4 h-4" />
                  Download as Word (.docx)
                </button>
                <button
                  onClick={handleDownloadHtml}
                  className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <FileDown className="w-4 h-4" />
                  Download as HTML
                </button>
                <button
                  onClick={handleDownloadText}
                  className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 rounded-b-lg"
                >
                  <FileDown className="w-4 h-4" />
                  Download as Text
                </button>
              </div>
            </div>
            
            <div className="relative" ref={saveDropdownRef}>
              <div className="flex">
                <button
                  onClick={() => {
                    if (hasChanges) {
                      handleSave();
                    }
                  }}
                  className={`px-4 py-2 rounded-l-lg flex items-center gap-2 text-sm font-medium transition-colors ${
                    hasChanges 
                      ? 'bg-teal-600 text-white hover:bg-teal-700' 
                      : 'bg-slate-200 text-slate-500 cursor-default'
                  } ${saving ? 'opacity-75' : ''}`}
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      {hasChanges ? 'Save' : 'Saved'}
                    </>
                  )}
                </button>
                <button
                  onClick={() => setShowSaveDropdown(!showSaveDropdown)}
                  disabled={saving}
                  className={`px-2 py-2 rounded-r-lg border-l transition-colors ${
                    hasChanges 
                      ? 'bg-teal-600 text-white hover:bg-teal-700 border-teal-500' 
                      : 'bg-slate-200 text-slate-500 border-slate-300'
                  } ${saving ? 'opacity-75' : ''}`}
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${showSaveDropdown ? 'rotate-180' : ''}`} />
                </button>
              </div>
              
              {showSaveDropdown && (
                <div className="absolute right-0 mt-1 w-48 bg-white border border-slate-200 rounded-lg shadow-lg z-20">
                  <button
                    onClick={() => {
                      handleSave();
                      setShowSaveDropdown(false);
                    }}
                    disabled={!hasChanges || saving}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 rounded-t-lg ${
                      hasChanges && !saving
                        ? 'text-slate-700 hover:bg-slate-50'
                        : 'text-slate-400 cursor-default'
                    }`}
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </button>
                  <button
                    onClick={() => {
                      setNewDraftName(draftName + ' (Copy)');
                      setShowSaveAsModal(true);
                      setShowSaveDropdown(false);
                    }}
                    disabled={saving}
                    className="w-full px-4 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 rounded-b-lg border-t border-slate-100"
                  >
                    <Copy className="w-4 h-4" />
                    Save As Copy...
                  </button>
                </div>
              )}
            </div>
            
            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              title={isFullScreen ? "Exit Full Screen (Esc)" : "Full Screen (F11)"}
            >
              {isFullScreen ? (
                <Minimize2 className="w-5 h-5" />
              ) : (
                <Maximize2 className="w-5 h-5" />
              )}
            </button>
            
            <button
              onClick={() => {
                if (hasChanges) {
                  if (window.confirm('You have unsaved changes. Close without saving?')) {
                    onClose();
                  }
                } else {
                  onClose();
                }
              }}
              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        {message && (
          <div className={`mx-6 mt-4 p-3 rounded-lg text-sm font-medium ${
            message.includes('success') || message.includes('Restored') || message.includes('Saved') || message.includes('Downloaded') || message.includes('imported')
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : message.includes('Failed')
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
          }`}>
            {message}
          </div>
        )}
        
        <div className="flex flex-1 overflow-hidden">
          <div className={`flex flex-col flex-1 ${showVersionHistory ? 'pr-0' : ''}`}>
            <EditorToolbar editor={editor} />
            
            <div 
              ref={editorContainerRef}
              className="flex-1 overflow-y-auto bg-slate-100"
              onMouseUp={handleMouseUp}
            >
              <div className={`mx-auto my-6 bg-white shadow-xl rounded ${
                isFullScreen ? 'max-w-[850px]' : 'max-w-[816px]'
              }`}
              style={{
                minHeight: isFullScreen ? 'calc(100vh - 280px)' : '1056px',
              }}>
                {loadingContent ? (
                  <div className="flex items-center justify-center h-64 py-32">
                    <div className="text-center">
                      <Loader2 className="w-8 h-8 text-teal-600 animate-spin mx-auto mb-4" />
                      <p className="text-slate-600">Loading document content...</p>
                    </div>
                  </div>
                ) : (
                  <div className="px-[72px] py-[72px]">
                    <EditorContent 
                      editor={editor} 
                      className="prose prose-slate max-w-none focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-sm text-slate-500">
              <div className="flex items-center gap-4">
                <span>
                  {editor?.storage?.characterCount?.words() || 0} words
                </span>
                <span>•</span>
                <span>
                  {editor?.storage?.characterCount?.characters() || 0} characters
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-500" />
                <span>Select text for AI assistance • Ctrl+S to save • Drag & drop images • F11 for full screen</span>
              </div>
            </div>
          </div>
          
          {showVersionHistory && (
            <VersionPanel
              caseId={caseId}
              draftId={draft?.id}
              draftName={draftName}
              onClose={() => setShowVersionHistory(false)}
              onRestore={handleRestoreVersion}
            />
          )}
        </div>
      </div>
      
      {aiPopup && (
        <AIAssistant
          selectedText={aiPopup.text}
          position={aiPopup.position}
          onClose={() => setAiPopup(null)}
          onInsertBelow={handleAIInsertBelow}
          onReplace={handleAIReplace}
          editor={editor}
        />
      )}
      
      {showSaveAsModal && (
        <div className="fixed inset-0 bg-black/50 z-60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Save As New Draft</h3>
            <input
              type="text"
              value={newDraftName}
              onChange={(e) => setNewDraftName(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent mb-4"
              placeholder="Enter new draft name"
              autoFocus
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowSaveAsModal(false);
                  setNewDraftName('');
                }}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveAs}
                disabled={saving || !newDraftName.trim()}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
