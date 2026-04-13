import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { documentRequestService } from '../services/caseService';
import SpellCheckTextarea from '../components/SpellCheckTextarea';
// Add this import at the top
import DuplicateFileModal from '../components/DuplicateFileModal';

export default function DocumentRequestForm() {
  const { token } = useParams();
  const [requestInfo, setRequestInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [files, setFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState({});
  const fileInputRef = useRef(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  // Add these state variables
  const [duplicateFile, setDuplicateFile] = useState(null);
  const [pendingFileIndex, setPendingFileIndex] = useState(null);

  const [formData, setFormData] = useState({
    clientNarrative: '',
    certifyAccurate: false,
  });
  
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechSupported(true);
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';
      
      recognitionRef.current.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript + ' ';
          }
        }
        if (transcript) {
          setFormData(prev => ({
            ...prev,
            clientNarrative: prev.clientNarrative + transcript
          }));
        }
      };
      
      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };
      
      recognitionRef.current.onend = () => {
        setIsRecording(false);
      };
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);
  
  const toggleRecording = () => {
    if (!recognitionRef.current) return;
    
    if (isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
    }
  };

  useEffect(() => {
    validateToken();
  }, [token]);

  const validateToken = async () => {
    try {
      const response = await documentRequestService.validateToken(token);
      if (response.valid) {
        setRequestInfo(response);
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to validate document request link. Please contact your attorney.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  // Replace the handleFileChange function:
  const handleFileChange = async (e) => {
    const newFiles = Array.from(e.target.files);
    
    for (let i = 0; i < newFiles.length; i++) {
      const file = newFiles[i];
      
      const existingFile = files.find(f => f.name === file.name);
      if (existingFile) {
        setPendingFileIndex({ file, index: files.length + i });
        setDuplicateFile(file.name);
        return;
      }
    }
    
    setFiles(prev => [...prev, ...newFiles]);
    e.target.value = '';
  };

  // Add handlers
  const handleOverrideDuplicateFile = () => {
    if (!pendingFileIndex) return;
    
    setFiles(prev => {
      const newFiles = [...prev];
      const existingIndex = newFiles.findIndex(f => f.name === duplicateFile);
      if (existingIndex !== -1) {
        newFiles[existingIndex] = pendingFileIndex.file;
      } else {
        newFiles.push(pendingFileIndex.file);
      }
      return newFiles;
    });
    
    setDuplicateFile(null);
    setPendingFileIndex(null);
  };

  const handleRenameDuplicateFile = (newFileName) => {
    if (!pendingFileIndex) return;
    
    const renamedFile = new File([pendingFileIndex.file], newFileName, {
      type: pendingFileIndex.file.type,
      lastModified: pendingFileIndex.file.lastModified,
    });
    
    setFiles(prev => [...prev, renamedFile]);
    setDuplicateFile(null);
    setPendingFileIndex(null);
  };

  const handleCancelDuplicateFile = () => {
    setDuplicateFile(null);
    setPendingFileIndex(null);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.certifyAccurate) {
      setError('Please confirm that the information provided is accurate.');
      return;
    }

    if (files.length === 0) {
      setError('Please upload at least one document.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      // Upload all files first
      for (const file of files) {
        try {
          setUploadProgress(prev => ({ ...prev, [file.name]: 'uploading' }));
          const result = await documentRequestService.uploadDocument(token, file);
          
          if (result.isDuplicate) {
            setError(`File "${result.fileName}" already exists. Please remove it or rename it before submitting.`);
            setSubmitting(false);
            return;
          }
          
          setUploadProgress(prev => ({ ...prev, [file.name]: 'complete' }));
        } catch (uploadErr) {
          console.error('Failed to upload document:', file.name, uploadErr);
          setUploadProgress(prev => ({ ...prev, [file.name]: 'error' }));
        }
      }

      const fileNames = files.map(file => file.name);

      // Submit the form
      const response = await documentRequestService.submitDocuments(token, {
        clientNarrative: formData.clientNarrative,
        documentCount: files.length,
        fileNames: fileNames,
      });
      
      if (response.valid) {
        // SUCCESS - Clear everything and show success message
        setFiles([]);           // ← Clear files array
        setUploadProgress({});  // ← Clear upload progress
        setFormData({           // ← Reset form
          clientNarrative: '',
          certifyAccurate: false,
        });
        setSuccess(true);       // ← Show success screen
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to submit documents. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-teal-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="w-12 h-12 border-3 border-slate-200 rounded-full"></div>
            <div className="absolute top-0 left-0 w-12 h-12 border-3 border-transparent border-t-teal-500 rounded-full animate-spin"></div>
          </div>
          <p className="mt-4 text-slate-600 font-medium">Validating your document request link...</p>
        </div>
      </div>
    );
  }

  if (error && !requestInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-teal-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-10 max-w-md text-center border border-slate-200 shadow-xl">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-3">Invalid Link</h2>
          <p className="text-slate-600">{error}</p>
          <p className="text-slate-500 text-sm mt-4">Please contact your attorney for a new document request link.</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-teal-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-10 max-w-md text-center border border-slate-200 shadow-xl">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-3">Documents Submitted!</h2>
          <p className="text-slate-600">Your documents have been securely submitted to your attorney.</p>
          <p className="text-slate-500 text-sm mt-4">They will review your documents and be in touch with you soon.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-teal-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-slate-700 to-teal-600 rounded-xl mb-4 shadow-lg">
            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Document Upload</h1>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-slate-200">
            <span className="text-slate-600 text-sm">Case:</span>
            <span className="font-semibold text-slate-800">{requestInfo?.caseRequisitionId || `#${requestInfo?.caseId}`}</span>
          </div>
        </div>

        {requestInfo?.requestMessage && (
          <div className="mb-6 p-4 bg-teal-50 border border-teal-200 text-teal-800 rounded-lg">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              <div>
                <p className="font-medium">Message from {requestInfo?.createdByName || 'your attorney'}:</p>
                <p className="mt-1 text-teal-700">{requestInfo.requestMessage}</p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-3">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-teal-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-800">Upload Documents</h2>
                <p className="text-sm text-slate-500">Upload the requested documents for your case</p>
              </div>
            </div>
            
            <div
              className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-teal-400 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                multiple
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.heic,.gif"
              />
              <svg className="w-10 h-10 text-slate-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              <p className="text-slate-600 font-medium">Click to upload or drag and drop</p>
              <p className="text-slate-400 text-sm mt-1">PDF, DOC, DOCX, JPG, PNG, HEIC (max 25MB each)</p>
            </div>
            
            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                {files.map((file, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <svg className="w-5 h-5 text-teal-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-700 truncate">{file.name}</p>
                        <p className="text-xs text-slate-400">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {uploadProgress[file.name] === 'complete' && (
                        <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                      {uploadProgress[file.name] === 'uploading' && (
                        <div className="w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
                      )}
                      {uploadProgress[file.name] === 'error' && (
                        <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      )}
                      {!submitting && (
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-teal-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-800">Additional Notes</h2>
                  <p className="text-sm text-slate-500">Optional: Add any additional information about the documents</p>
                </div>
              </div>
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`p-2.5 rounded-lg transition-all ${
                    isRecording 
                      ? 'bg-red-500 text-white shadow-lg animate-pulse' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  title={isRecording ? 'Stop recording' : 'Start voice input'}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </button>
              )}
            </div>
            <SpellCheckTextarea                
                value={formData.clientNarrative}
                onChange={(e) =>
                  setFormData(prev => ({
                    ...prev,
                    clientNarrative: e.target.value
                  }))
                }
                placeholder="Enter any additional notes..."
                className="
                  w-full
                  min-h-[120px]
                  bg-white
                  text-slate-800
                  border
                  border-slate-300
                  rounded-lg
                  p-3
                "
                rows={4}
                name="clientNarrative"
                enableGhostText={false}
            />
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-slate-100 to-teal-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-slate-800">Confirmation</h2>
            </div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="certifyAccurate"
                checked={formData.certifyAccurate}
                onChange={handleChange}
                className="mt-1 w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500"
              />
              <span className="text-sm text-slate-600">
                I confirm that the documents I am uploading are accurate and relevant to my case.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || files.length === 0}
            className="w-full py-4 px-6 bg-gradient-to-r from-slate-700 to-teal-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-3"
          >
            {submitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Uploading Documents...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                Submit Documents ({files.length} file{files.length !== 1 ? 's' : ''})
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-6">
          Your documents are encrypted and securely transmitted to your attorney.
        </p>
      </div>
      {/* // Add the modal before the closing </div> tag: */}
      {duplicateFile && (
        <DuplicateFileModal
          fileName={duplicateFile}
          onOverride={handleOverrideDuplicateFile}
          onRename={handleRenameDuplicateFile}
          onCancel={handleCancelDuplicateFile}
        />
      )}
    </div>
  );
}
