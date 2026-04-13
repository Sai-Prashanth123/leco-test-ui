import { useState } from 'react';

export default function DuplicateFileModal({ fileName, onOverride, onRename, onCancel }) {
  const [newFileName, setNewFileName] = useState('');
  const [showRenameInput, setShowRenameInput] = useState(false);
  const [error, setError] = useState('');

  const handleRename = () => {
    if (!newFileName.trim()) {
      setError('Please enter a new filename');
      return;
    }
    if (newFileName.trim() === fileName) {
      setError('Please enter a different filename');
      return;
    }
    onRename(newFileName.trim());
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-800">File Already Exists</h3>
              <p className="text-sm text-slate-600 mt-1">
                A file named <span className="font-medium text-slate-800">"{fileName}"</span> already exists
              </p>
            </div>
          </div>

          {!showRenameInput ? (
            <div className="space-y-3 mt-6">
              <p className="text-sm text-slate-600">
                Would you like to override the existing file or save with a different name?
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <button
                  onClick={onOverride}
                  className="flex-1 px-4 py-2.5 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Override
                </button>
                <button
                  onClick={() => setShowRenameInput(true)}
                  className="flex-1 px-4 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  Rename
                </button>
              </div>

              <button
                onClick={onCancel}
                className="w-full px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="space-y-4 mt-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  New filename
                </label>
                <input
                  type="text"
                  value={newFileName}
                  onChange={(e) => {
                    setNewFileName(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter new filename"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                  autoFocus
                />
                {error && (
                  <p className="mt-2 text-sm text-red-600">{error}</p>
                )}
                <p className="mt-2 text-xs text-slate-500">
                  Original: {fileName}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleRename}
                  className="flex-1 px-4 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium"
                >
                  Save with New Name
                </button>
                <button
                  onClick={() => {
                    setShowRenameInput(false);
                    setNewFileName('');
                    setError('');
                  }}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-medium"
                >
                  Back
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}