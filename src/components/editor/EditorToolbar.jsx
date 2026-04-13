import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Undo,
  Redo,
  Highlighter,
  Minus,
  Plus,
  Link as LinkIcon,
  Table,
  Subscript,
  Superscript,
  Check,
  ChevronDown,
  X,
  Image as ImageIcon,
  Quote,
} from 'lucide-react';

const fontFamilies = [
  { name: 'Arial', value: 'Arial' },
  { name: 'Times New Roman', value: 'Times New Roman' },
  { name: 'Georgia', value: 'Georgia' },
  { name: 'Verdana', value: 'Verdana' },
  { name: 'Courier New', value: 'Courier New' },
  { name: 'Calibri', value: 'Calibri' },
  { name: 'Trebuchet MS', value: 'Trebuchet MS' },
];

const fontSizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];

const styles = [
  { name: 'Normal', value: 'paragraph', level: null },
  { name: 'Heading 1', value: 'heading', level: 1 },
  { name: 'Heading 2', value: 'heading', level: 2 },
  { name: 'Heading 3', value: 'heading', level: 3 },
  { name: 'Quote', value: 'blockquote', level: null },
];

const textColors = [
  '#000000', '#434343', '#666666', '#999999', '#CCCCCC',
  '#980000', '#FF0000', '#FF9900', '#FFFF00', '#00FF00',
  '#00FFFF', '#4A86E8', '#0000FF', '#9900FF', '#FF00FF',
];

const highlightColors = [
  '#FFFF00', '#00FF00', '#00FFFF', '#FF00FF', '#FF0000',
  '#FEF08A', '#BBF7D0', '#A5F3FC', '#DDD6FE', '#FECDD3',
  'transparent',
];

export default function EditorToolbar({ editor }) {
  const [showFontDropdown, setShowFontDropdown] = useState(false);
  const [showSizeDropdown, setShowSizeDropdown] = useState(false);
  const [showStyleDropdown, setShowStyleDropdown] = useState(false);
  const [showColorDropdown, setShowColorDropdown] = useState(false);
  const [showHighlightDropdown, setShowHighlightDropdown] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [currentSize, setCurrentSize] = useState(12);
  
  const fontDropdownRef = useRef(null);
  const sizeDropdownRef = useRef(null);
  const styleDropdownRef = useRef(null);
  const colorDropdownRef = useRef(null);
  const highlightDropdownRef = useRef(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (fontDropdownRef.current && !fontDropdownRef.current.contains(event.target)) {
        setShowFontDropdown(false);
      }
      if (sizeDropdownRef.current && !sizeDropdownRef.current.contains(event.target)) {
        setShowSizeDropdown(false);
      }
      if (styleDropdownRef.current && !styleDropdownRef.current.contains(event.target)) {
        setShowStyleDropdown(false);
      }
      if (colorDropdownRef.current && !colorDropdownRef.current.contains(event.target)) {
        setShowColorDropdown(false);
      }
      if (highlightDropdownRef.current && !highlightDropdownRef.current.contains(event.target)) {
        setShowHighlightDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!editor) return null;

  const ToolbarButton = ({ onClick, isActive, children, title, disabled }) => (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
        isActive ? 'bg-teal-100 text-teal-600' : 'text-slate-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  );

  const Divider = () => <div className="w-px h-6 bg-slate-300 mx-1" />;

  const handleSetLink = () => {
    if (linkUrl) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
    }
    setShowLinkModal(false);
    setLinkUrl('');
  };

  const handleRemoveLink = () => {
    editor.chain().focus().unsetLink().run();
    setShowLinkModal(false);
  };

  const handleInsertImage = () => {
    if (imageUrl) {
      editor.chain().focus().setImage({ src: imageUrl }).run();
    }
    setShowImageModal(false);
    setImageUrl('');
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const src = event.target?.result;
        if (src) {
          editor.chain().focus().setImage({ src }).run();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const insertTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const computeFontSize = useCallback(() => {
    if (!editor) return 12;
    
    const fontSize = editor.getAttributes('textStyle').fontSize;
    if (fontSize) {
      const sizeStr = String(fontSize);
      const numMatch = sizeStr.match(/(\d+)/);
      if (numMatch) {
        return parseInt(numMatch[1]) || 12;
      }
    }
    if (editor.isActive('heading', { level: 1 })) return 32;
    if (editor.isActive('heading', { level: 2 })) return 24;
    if (editor.isActive('heading', { level: 3 })) return 18;
    return 12;
  }, [editor]);

  useEffect(() => {
    if (!editor) return;

    const updateSize = () => {
      setCurrentSize(computeFontSize());
    };

    updateSize();
    editor.on('selectionUpdate', updateSize);
    editor.on('transaction', updateSize);

    return () => {
      editor.off('selectionUpdate', updateSize);
      editor.off('transaction', updateSize);
    };
  }, [editor, computeFontSize]);

  const increaseFontSize = () => {
    const currentIndex = fontSizes.findIndex(s => s >= currentSize);
    if (currentIndex < fontSizes.length - 1) {
      const newSize = fontSizes[currentIndex + 1];
      editor.chain().focus().setFontSize(`${newSize}pt`).run();
    }
  };

  const decreaseFontSize = () => {
    const currentIndex = fontSizes.findIndex(s => s >= currentSize);
    if (currentIndex > 0) {
      const newSize = fontSizes[currentIndex - 1];
      editor.chain().focus().setFontSize(`${newSize}pt`).run();
    }
  };

  const setFontSizeValue = (size) => {
    editor.chain().focus().setFontSize(`${size}pt`).run();
    setShowSizeDropdown(false);
  };

  const getCurrentFont = () => {
    const font = editor.getAttributes('textStyle').fontFamily;
    return font || 'Arial';
  };

  const getCurrentStyle = () => {
    if (editor.isActive('heading', { level: 1 })) return 'Heading 1';
    if (editor.isActive('heading', { level: 2 })) return 'Heading 2';
    if (editor.isActive('heading', { level: 3 })) return 'Heading 3';
    if (editor.isActive('blockquote')) return 'Quote';
    return 'Normal';
  };

  const applyStyle = (style) => {
    if (style.value === 'paragraph') {
      editor.chain().focus().setParagraph().run();
    } else if (style.value === 'heading') {
      editor.chain().focus().toggleHeading({ level: style.level }).run();
    } else if (style.value === 'blockquote') {
      editor.chain().focus().toggleBlockquote().run();
    }
    setShowStyleDropdown(false);
  };

  return (
    <div className="bg-slate-50 border-b border-slate-200 px-2 py-1.5">
      <div className="flex flex-wrap items-center gap-0.5">
        <ToolbarButton onClick={() => editor.chain().focus().undo().run()} title="Undo (Ctrl+Z)">
          <Undo className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().redo().run()} title="Redo (Ctrl+Y)">
          <Redo className="w-4 h-4" />
        </ToolbarButton>

        <Divider />

        <div className="relative" ref={styleDropdownRef}>
          <button
            onClick={() => setShowStyleDropdown(!showStyleDropdown)}
            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200 transition-colors text-sm min-w-[90px] border border-slate-300 bg-white"
          >
            <span className="truncate">{getCurrentStyle()}</span>
            <ChevronDown className="w-3 h-3 flex-shrink-0" />
          </button>
          {showStyleDropdown && (
            <div className="absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-lg z-20 py-1 min-w-[140px] max-h-64 overflow-y-auto">
              {styles.map((style) => (
                <button
                  key={style.name}
                  onClick={() => applyStyle(style)}
                  className="flex items-center w-full text-left px-3 py-1.5 hover:bg-slate-100"
                >
                  {getCurrentStyle() === style.name && <Check className="w-4 h-4 mr-2 text-teal-600" />}
                  <span className={`${getCurrentStyle() === style.name ? '' : 'ml-6'} ${
                    style.name === 'Heading 1' ? 'text-lg font-bold' :
                    style.name === 'Heading 2' ? 'text-base font-bold' :
                    style.name === 'Heading 3' ? 'text-sm font-bold' :
                    style.name === 'Quote' ? 'italic border-l-2 border-slate-400 pl-2' :
                    ''
                  }`}>
                    {style.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <Divider />

        <div className="relative" ref={fontDropdownRef}>
          <button
            onClick={() => setShowFontDropdown(!showFontDropdown)}
            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200 transition-colors text-sm min-w-[100px] border border-slate-300 bg-white"
          >
            <span className="truncate" style={{ fontFamily: getCurrentFont() }}>{getCurrentFont()}</span>
            <ChevronDown className="w-3 h-3 flex-shrink-0" />
          </button>
          {showFontDropdown && (
            <div className="absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-lg z-20 py-1 min-w-[160px] max-h-64 overflow-y-auto">
              {fontFamilies.map((font) => (
                <button
                  key={font.value}
                  onClick={() => {
                    editor.chain().focus().setFontFamily(font.value).run();
                    setShowFontDropdown(false);
                  }}
                  className="flex items-center w-full text-left px-3 py-1.5 hover:bg-slate-100"
                  style={{ fontFamily: font.value }}
                >
                  {getCurrentFont() === font.value && <Check className="w-4 h-4 mr-2 text-teal-600" />}
                  <span className={getCurrentFont() === font.value ? '' : 'ml-6'}>{font.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <Divider />

        <div className="relative flex items-center" ref={sizeDropdownRef}>
          <button
            onClick={decreaseFontSize}
            className="p-1 hover:bg-slate-200 rounded text-slate-600"
            title="Decrease font size"
          >
            <Minus className="w-3 h-3" />
          </button>
          <button
            onClick={() => setShowSizeDropdown(!showSizeDropdown)}
            className="flex items-center gap-0.5 px-2 py-1 hover:bg-slate-200 rounded text-sm min-w-[40px] justify-center border border-slate-300 bg-white mx-0.5"
          >
            {currentSize}
          </button>
          <button
            onClick={increaseFontSize}
            className="p-1 hover:bg-slate-200 rounded text-slate-600"
            title="Increase font size"
          >
            <Plus className="w-3 h-3" />
          </button>
          {showSizeDropdown && (
            <div className="absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-lg z-20 py-1 min-w-[60px] max-h-48 overflow-y-auto">
              {fontSizes.map((size) => (
                <button
                  key={size}
                  onClick={() => setFontSizeValue(size)}
                  className={`w-full text-left px-3 py-1 hover:bg-slate-100 text-sm ${
                    currentSize === size ? 'bg-teal-100 text-teal-700' : ''
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
        </div>

        <Divider />

        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive('bold')}
          title="Bold (Ctrl+B)"
        >
          <Bold className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive('italic')}
          title="Italic (Ctrl+I)"
        >
          <Italic className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive('underline')}
          title="Underline (Ctrl+U)"
        >
          <UnderlineIcon className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive('strike')}
          title="Strikethrough"
        >
          <Strikethrough className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleSubscript().run()}
          isActive={editor.isActive('subscript')}
          title="Subscript"
        >
          <Subscript className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
          isActive={editor.isActive('superscript')}
          title="Superscript"
        >
          <Superscript className="w-4 h-4" />
        </ToolbarButton>

        <Divider />

        <div className="relative" ref={colorDropdownRef}>
          <ToolbarButton 
            onClick={() => setShowColorDropdown(!showColorDropdown)}
            title="Text color"
          >
            <div className="flex flex-col items-center">
              <span className="text-sm font-bold">A</span>
              <div className="w-4 h-1 bg-current mt-0.5 rounded" style={{ backgroundColor: editor.getAttributes('textStyle').color || '#000000' }} />
            </div>
          </ToolbarButton>
          {showColorDropdown && (
            <div className="absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-lg z-20 p-2">
              <div className="grid grid-cols-5 gap-1">
                {textColors.map((color) => (
                  <button
                    key={color}
                    onClick={() => {
                      editor.chain().focus().setColor(color).run();
                      setShowColorDropdown(false);
                    }}
                    className="w-6 h-6 rounded border border-slate-200 hover:scale-110 transition-transform"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative" ref={highlightDropdownRef}>
          <ToolbarButton 
            onClick={() => setShowHighlightDropdown(!showHighlightDropdown)}
            isActive={editor.isActive('highlight')}
            title="Highlight"
          >
            <Highlighter className="w-4 h-4" />
          </ToolbarButton>
          {showHighlightDropdown && (
            <div className="absolute top-full left-0 mt-1 bg-white border rounded-lg shadow-lg z-20 p-2">
              <div className="grid grid-cols-5 gap-1">
                {highlightColors.map((color, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (color === 'transparent') {
                        editor.chain().focus().unsetHighlight().run();
                      } else {
                        editor.chain().focus().toggleHighlight({ color }).run();
                      }
                      setShowHighlightDropdown(false);
                    }}
                    className={`w-6 h-6 rounded border border-slate-200 hover:scale-110 transition-transform ${
                      color === 'transparent' ? 'bg-white relative' : ''
                    }`}
                    style={{ backgroundColor: color === 'transparent' ? undefined : color }}
                    title={color === 'transparent' ? 'Remove highlight' : color}
                  >
                    {color === 'transparent' && (
                      <X className="w-4 h-4 absolute inset-0 m-auto text-slate-400" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <Divider />

        <ToolbarButton 
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          isActive={editor.isActive({ textAlign: 'left' })}
          title="Align left"
        >
          <AlignLeft className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          isActive={editor.isActive({ textAlign: 'center' })}
          title="Align center"
        >
          <AlignCenter className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          isActive={editor.isActive({ textAlign: 'right' })}
          title="Align right"
        >
          <AlignRight className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          isActive={editor.isActive({ textAlign: 'justify' })}
          title="Justify"
        >
          <AlignJustify className="w-4 h-4" />
        </ToolbarButton>

        <Divider />

        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive('bulletList')}
          title="Bullet list"
        >
          <List className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive('orderedList')}
          title="Numbered list"
        >
          <ListOrdered className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          isActive={editor.isActive('blockquote')}
          title="Block quote"
        >
          <Quote className="w-4 h-4" />
        </ToolbarButton>

        <Divider />

        <ToolbarButton 
          onClick={() => setShowLinkModal(true)}
          isActive={editor.isActive('link')}
          title="Insert link"
        >
          <LinkIcon className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={() => setShowImageModal(true)}
          title="Insert image"
        >
          <ImageIcon className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton 
          onClick={insertTable}
          title="Insert table"
        >
          <Table className="w-4 h-4" />
        </ToolbarButton>
      </div>

      {showLinkModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Insert Link</h3>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent mb-4"
              placeholder="https://example.com"
              autoFocus
            />
            <div className="flex justify-between">
              {editor.isActive('link') && (
                <button
                  onClick={handleRemoveLink}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  Remove Link
                </button>
              )}
              <div className="flex gap-2 ml-auto">
                <button
                  onClick={() => {
                    setShowLinkModal(false);
                    setLinkUrl('');
                  }}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSetLink}
                  disabled={!linkUrl.trim()}
                  className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
                >
                  Insert
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showImageModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Insert Image</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Upload from computer
                </label>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    handleImageUpload(e);
                    setShowImageModal(false);
                  }}
                  className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-teal-50 file:text-teal-600 hover:file:bg-teal-100"
                />
              </div>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="bg-white px-2 text-slate-500">or</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Image URL
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent"
                  placeholder="https://example.com/image.jpg"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => {
                  setShowImageModal(false);
                  setImageUrl('');
                }}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleInsertImage}
                disabled={!imageUrl.trim()}
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                Insert
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
        ref={imageInputRef}
      />
    </div>
  );
}
