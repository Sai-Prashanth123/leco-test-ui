import { useState, useEffect } from 'react';
import { X, Clock, RotateCcw, GitCompare, Loader2, FileText, ChevronRight, Eye } from 'lucide-react';
import { caseService } from '../../services/caseService';
import DiffViewer from './DiffViewer';

export default function VersionPanel({ caseId, draftId, draftName, onClose, onRestore, onVersionView }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedVersions, setSelectedVersions] = useState([]);
  const [diffData, setDiffData] = useState(null);
  const [loadingDiff, setLoadingDiff] = useState(false);

  useEffect(() => {
    loadVersions();
  }, [caseId, draftId]);

  const loadVersions = async () => {
    setLoading(true);
    try {
      const response = await caseService.getDraftVersions(caseId, draftId);
      setVersions(Array.isArray(response) ? response : []);
    } catch (err) {
      console.error('Failed to load version history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (versionNumber) => {
    if (!window.confirm(`Restore to version ${versionNumber}? This will create a new version.`)) return;

    setRestoring(versionNumber);
    try {
      const response = await caseService.restoreVersion(caseId, draftId, versionNumber);
      await loadVersions();
      if (onRestore) {
        onRestore(response.data || response);
      }
    } catch (err) {
      console.error('Failed to restore version:', err);
    } finally {
      setRestoring(null);
    }
  };

  const handleVersionSelect = (versionNumber) => {
    if (!compareMode) return;

    setSelectedVersions((prev) => {
      if (prev.includes(versionNumber)) {
        return prev.filter((v) => v !== versionNumber);
      }
      if (prev.length >= 2) {
        return [prev[1], versionNumber];
      }
      return [...prev, versionNumber];
    });
  };

  const handleCompare = async () => {
    if (selectedVersions.length !== 2) return;

    setLoadingDiff(true);
    try {
      const [v1, v2] = selectedVersions.sort((a, b) => a - b);
      const response = await caseService.compareDraftVersions(caseId, draftId, v1, v2);
      setDiffData(response);
    } catch (err) {
      console.error('Failed to compare versions:', err);
    } finally {
      setLoadingDiff(false);
    }
  };

  const handleQuickCompare = async (versionNumber) => {
    const currentVersion = versions[0]?.versionNumber;
    if (!currentVersion || versionNumber === currentVersion) return;

    setLoadingDiff(true);
    try {
      const [v1, v2] = [versionNumber, currentVersion].sort((a, b) => a - b);
      const response = await caseService.compareDraftVersions(caseId, draftId, v1, v2);
      setDiffData(response);
    } catch (err) {
      console.error('Failed to compare versions:', err);
    } finally {
      setLoadingDiff(false);
    }
  };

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

  const getSourceBadge = (source) => {
    const badges = {
      'AI_GENERATED': { label: 'AI', bg: 'bg-purple-100', text: 'text-purple-700' },
      'MANUAL_EDIT': { label: 'Manual Edits', bg: 'bg-yellow-100', text: 'text-yellow-700' },
      'FILE_UPLOAD': { label: 'Uploaded', bg: 'bg-green-100', text: 'text-green-700' },
      'RESTORED': { label: 'Restored', bg: 'bg-blue-100', text: 'text-blue-700' }
    };
    const badge = badges[source] || { label: source, bg: 'bg-slate-100', text: 'text-slate-700' };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  if (diffData) {
    return (
      <DiffViewer
        diffData={diffData}
        onClose={() => {
          setDiffData(null);
          setSelectedVersions([]);
          setCompareMode(false);
        }}
      />
    );
  }

  return (
    <div className="w-96 bg-white border-l border-slate-200 flex flex-col shadow-lg max-h-full">
      <div className="p-4 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" />
            <h3 className="font-semibold text-slate-800">Version History</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-200 rounded transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          {draftName} - {versions.length} versions
        </p>
      </div>

      <div className="p-3 border-b border-slate-200 space-y-2">
        <button
          onClick={() => {
            setCompareMode(!compareMode);
            setSelectedVersions([]);
          }}
          className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg transition-colors font-medium ${
            compareMode
              ? 'bg-teal-600 text-white'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
        >
          <GitCompare className="w-4 h-4" />
          {compareMode ? 'Cancel Compare Mode' : 'Compare Versions'}
        </button>

        {compareMode && (
          <div className="bg-teal-50 rounded-lg p-3">
            <p className="text-sm text-teal-700 text-center mb-2">
              Select 2 versions to compare
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className={`px-3 py-1 rounded text-sm ${selectedVersions[0] ? 'bg-teal-200 text-teal-800' : 'bg-slate-200 text-slate-500'}`}>
                {selectedVersions[0] ? formatVersion(selectedVersions[0]) : 'Version 1'}
              </span>
              <ChevronRight className="w-4 h-4 text-teal-600" />
              <span className={`px-3 py-1 rounded text-sm ${selectedVersions[1] ? 'bg-teal-200 text-teal-800' : 'bg-slate-200 text-slate-500'}`}>
                {selectedVersions[1] ? formatVersion(selectedVersions[1]) : 'Version 2'}
              </span>
            </div>
            {selectedVersions.length === 2 && (
              <button
                onClick={handleCompare}
                disabled={loadingDiff}
                className="w-full mt-3 flex items-center justify-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50"
              >
                {loadingDiff ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    Show Changes
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
          </div>
        ) : versions.length === 0 ? (
          <div className="p-6 text-center text-slate-500">
            <FileText className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p>No version history available</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {versions.map((version, index) => {
              const isSelected = selectedVersions.includes(version.versionNumber);
              
              return (
                <div
                  key={version.id}
                  onClick={() => handleVersionSelect(version.versionNumber)}
                  className={`p-4 transition-all ${
                    compareMode ? 'cursor-pointer hover:bg-slate-50' : ''
                  } ${
                    isSelected
                      ? 'bg-teal-50 border-l-4 border-teal-500'
                      : 'border-l-4 border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-800 text-lg">
                          {formatVersion(version.versionNumber)}
                        </span>
                        {index === 0 && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                            Current
                          </span>
                        )}
                        {version.source && getSourceBadge(version.source)}
                      </div>
                      
                      <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                        <Clock className="w-3 h-3" />
                        {formatDate(version.createdAt)}
                      </div>
                      
                      {version.createdByName && (
                        <p className="text-xs text-slate-500 mt-1">
                          by {version.createdByName}
                        </p>
                      )}
                      
                      {version.changeDescription && (
                        <p className="text-sm text-slate-600 mt-2 bg-slate-50 rounded px-2 py-1">
                          {version.changeDescription}
                        </p>
                      )}
                    </div>

                    {!compareMode && (
                      <div className="flex flex-col gap-1 ml-2">
                        {index !== 0 && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQuickCompare(version.versionNumber);
                              }}
                              disabled={loadingDiff}
                              className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors text-xs flex items-center gap-1"
                              title="Compare with current"
                            >
                              <GitCompare className="w-4 h-4" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRestore(version.versionNumber);
                              }}
                              disabled={restoring === version.versionNumber}
                              className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                              title="Restore this version"
                            >
                              {restoring === version.versionNumber ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <RotateCcw className="w-4 h-4" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="p-3 border-t border-slate-200 bg-slate-50">
        <p className="text-xs text-slate-500 text-center">
          Click on a version to compare with current or restore
        </p>
      </div>
    </div>
  );
}
