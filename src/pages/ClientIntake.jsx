import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { intakeService } from '../services/caseService';
import SpellCheckTextarea from '../components/SpellCheckTextarea';
// Add this import at the top
import DuplicateFileModal from '../components/DuplicateFileModal';

export default function ClientIntake() {
  const { token } = useParams();
  const [caseInfo, setCaseInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [files, setFiles] = useState([]);
  const fileInputRef = useRef(null);
  // #14 — save-progress
  const [showRestoreBanner, setShowRestoreBanner] = useState(false);
  const savedDraftKey = token ? `intake-draft-${token}` : null;

  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  // Add these state variables
  const [duplicateFile, setDuplicateFile] = useState(null);
  const [pendingFileIndex, setPendingFileIndex] = useState(null);

  const [formData, setFormData] = useState({
    fullName: '',
    dateOfBirth: '',
    phoneNumber: '',
    emailAddress: '',
    defendantName: '',
    incidentType: 'Motor Vehicle (Texas)',
    incidentDate: '',
    clientNarrative: '',
    certifyAccurate: false,
    authorizeAttorney: false,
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
      const response = await intakeService.validateToken(token);
      if (response.valid) {
        setCaseInfo(response);
        // #14 — check for a saved draft before applying server defaults
        const saved = savedDraftKey && localStorage.getItem(savedDraftKey);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            // Only restore if there's real content beyond the pre-filled fields
            const hasContent = parsed.clientNarrative || parsed.phoneNumber || parsed.dateOfBirth;
            if (hasContent) {
              setFormData(parsed);
              setShowRestoreBanner(true);
              setLoading(false);
              return;
            }
          } catch { /* corrupt draft — ignore */ }
        }
        setFormData(prev => ({
          ...prev,
          emailAddress: response.clientEmail || '',
          fullName: response.clientName || '',
        }));
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to validate intake link. Please contact your attorney.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => {
      const next = { ...prev, [name]: type === 'checkbox' ? checked : value };
      // #14 — auto-save progress to localStorage on every change
      if (savedDraftKey) localStorage.setItem(savedDraftKey, JSON.stringify(next));
      return next;
    });
  };

  // Replace the handleFileChange function:
  const handleFileChange = async (e) => {
    const newFiles = Array.from(e.target.files);
    
    // Check each file for duplicates before adding
    for (let i = 0; i < newFiles.length; i++) {
      const file = newFiles[i];
      
      // Check if file already exists in current files array
      const existingFile = files.find(f => f.name === file.name);
      if (existingFile) {
        setPendingFileIndex(files.length + i);
        setDuplicateFile(file.name);
        // Store the file temporarily
        setPendingFileIndex({ file, index: files.length + i });
        return;
      }
    }
    
    // No duplicates, add all files
    setFiles(prev => [...prev, ...newFiles]);
    e.target.value = '';
  };

  // Add handlers for duplicate modal
  const handleOverrideDuplicateFile = () => {
    if (!pendingFileIndex) return;
    
    // Replace the file in the array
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
    
    // Create a renamed file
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

  // Update handleSubmit to handle duplicates during upload
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.certifyAccurate || !formData.authorizeAttorney) {
      setError('Please accept both consent checkboxes to continue.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      // Upload documents with duplicate handling
      if (files.length > 0) {
        for (const file of files) {
          try {
            const result = await intakeService.uploadIntakeDocument(token, file);
            
            // Handle server-side duplicate detection
            if (result.isDuplicate) {
              setError(`File "${result.fileName}" already exists. Please remove it or rename it before submitting.`);
              setSubmitting(false);
              return;
            }
          } catch (uploadErr) {
            console.error('Failed to upload document:', file.name, uploadErr);
          }
        }
      }

      const fileNames = files.map(file => file.name).join(', ');
      const payload = {
        ...formData,
        fileNames: fileNames,
        filesCount: files.length,
      };

      const response = await intakeService.submitIntakeForm(token, payload);
      if (response.valid) {
        // SUCCESS - Clear everything
        if (savedDraftKey) localStorage.removeItem(savedDraftKey);
        setFiles([]);                    // ← Clear files
        setFormData({                    // ← Reset form
          fullName: '',
          dateOfBirth: '',
          phoneNumber: '',
          emailAddress: '',
          defendantName: '',
          incidentType: 'Motor Vehicle (Texas)',
          incidentDate: '',
          clientNarrative: '',
          certifyAccurate: false,
          authorizeAttorney: false,
        });
        setSuccess(true);                // ← Show success screen
      } else {
        setError(response.message);
      }
    } catch (err) {
      setError('Failed to submit form. Please try again.');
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
          <p className="mt-4 text-slate-600 font-medium">Validating your intake link...</p>
        </div>
      </div>
    );
  }

  if (error && !caseInfo) {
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
          <p className="text-slate-500 text-sm mt-4">Please contact your attorney for a new intake link.</p>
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
          <h2 className="text-xl font-bold text-slate-800 mb-3">Thank You!</h2>
          <p className="text-slate-600">Your information has been securely submitted to your attorney.</p>
          <p className="text-slate-500 text-sm mt-4">They will be in touch with you soon regarding your case.</p>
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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Client Intake Form</h1>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-slate-200">
            <span className="text-slate-600 text-sm">Case:</span>
            <span className="font-semibold text-slate-800">{caseInfo?.caseRequisitionId || `#${caseInfo?.caseId}`}</span>
          </div>
        </div>

        {/* #14 — Restore saved draft banner */}
        {showRestoreBanner && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
            <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="flex-1">
              <p className="text-amber-800 font-medium text-sm">You have an unfinished draft</p>
              <p className="text-amber-700 text-sm mt-0.5">Your progress has been restored. You can continue where you left off.</p>
            </div>
            <button
              onClick={() => {
                setShowRestoreBanner(false);
                if (savedDraftKey) localStorage.removeItem(savedDraftKey);
                setFormData({ fullName: caseInfo?.clientName || '', dateOfBirth: '', phoneNumber: '', emailAddress: caseInfo?.clientEmail || '', defendantName: '', incidentType: 'Motor Vehicle (Texas)', incidentDate: '', clientNarrative: '', certifyAccurate: false, authorizeAttorney: false });
              }}
              className="text-amber-600 hover:text-amber-800 text-sm font-medium underline whitespace-nowrap"
            >
              Start fresh
            </button>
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-slate-800">Personal Information</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Date of Birth *</label>
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Phone Number *</label>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder="(555) 123-4567"
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Email Address *</label>
                <input
                  type="email"
                  name="emailAddress"
                  value={formData.emailAddress}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                  required
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-slate-800">Case Details</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Defendant Name *</label>
                <input
                  type="text"
                  name="defendantName"
                  value={formData.defendantName}
                  onChange={handleChange}
                  placeholder="Enter defendant's name"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Incident Type</label>
                  <input
                    type="text"
                    name="incidentType"
                    value={formData.incidentType}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg bg-slate-50 text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Date of Incident *</label>
                  <input
                    type="date"
                    name="incidentDate"
                    value={formData.incidentDate}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </div>
                <h2 className="text-lg font-semibold text-slate-800">Your Story</h2>
              </div>
              {/* #15 — always-visible dictation hint */}
              <div className="flex items-center gap-1.5 bg-purple-50 border border-purple-200 rounded-lg px-3 py-1.5 text-xs text-purple-700">
                <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
                <span>Voice dictation available</span>
              </div>
            </div>
            <p className="text-slate-500 text-sm mb-4 ml-13">
              Describe what happened in your own words.
              {speechSupported
                ? ' Click the microphone button below to speak instead of type.'
                : ' Tip: use your device\'s built-in voice typing (Windows key + H on Windows, or Dictation on Mac) to speak your story.'}
            </p>
            
            <div className="space-y-3">
              <div className="relative border border-slate-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-teal-400 focus-within:border-transparent transition-all">
                <SpellCheckTextarea
                  name="clientNarrative"
                  value={formData.clientNarrative}
                  onChange={handleChange}
                  rows={6}
                  placeholder="Describe what happened, your injuries, how the incident has affected your life, and any other details you think are important..."
                  className="border-0 rounded-lg resize-y min-h-[150px]"
                  whitelistWords={[formData.fullName, formData.defendantName]}
                />
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
                      isRecording 
                        ? 'bg-red-500 text-white hover:bg-red-600 animate-pulse' 
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <rect x="6" y="6" width="12" height="12" rx="1" />
                        </svg>
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                        Speak to Add Text
                      </>
                    )}
                  </button>
                )}
                
                {isRecording && (
                  <span className="text-sm text-red-600 flex items-center gap-1">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                    Listening... Speak clearly
                  </span>
                )}
              </div>
              
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">
                  {formData.clientNarrative.length > 0 
                    ? `${formData.clientNarrative.split(/\s+/).filter(w => w).length} words` 
                    : 'Start typing or click the microphone button to speak'}
                </p>
                <p className="text-xs text-slate-400">
                  Click on underlined words for spelling suggestions
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-slate-800">Upload Documents</h2>
            </div>
            <p className="text-slate-500 text-sm mb-6 ml-13">Crash reports, medical bills, insurance documents, and photos</p>
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-200 rounded-xl p-10 text-center cursor-pointer hover:border-teal-300 hover:bg-teal-50/30 transition-all"
            >
              <div className="w-14 h-14 bg-gradient-to-br from-slate-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <p className="text-slate-700 font-medium">Click to upload or drag and drop</p>
              <p className="text-slate-500 text-sm mt-2">PDF, JPG, PNG, DOC files (max 10MB each)</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileChange}
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
            />

            {files.length > 0 && (
              <div className="mt-6 space-y-3">
                {files.map((file, index) => (
                  <div key={index} className="flex items-center justify-between bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
                        <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-medium text-slate-800">{file.name}</p>
                        <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-sky-100 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-slate-800">Consent & Authorization</h2>
            </div>
            
            <div className="space-y-4">
              <label className="flex items-start gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer hover:bg-teal-50/30 hover:border-teal-200 transition-all">
                <input
                  type="checkbox"
                  name="certifyAccurate"
                  checked={formData.certifyAccurate}
                  onChange={handleChange}
                  className="mt-0.5 h-5 w-5 text-teal-600 rounded border-slate-300 focus:ring-teal-400"
                />
                <span className="text-slate-700">
                  I certify that the information provided above is accurate and complete to the best of my knowledge
                </span>
              </label>

              <label className="flex items-start gap-4 p-4 bg-slate-50 rounded-lg border border-slate-200 cursor-pointer hover:bg-teal-50/30 hover:border-teal-200 transition-all">
                <input
                  type="checkbox"
                  name="authorizeAttorney"
                  checked={formData.authorizeAttorney}
                  onChange={handleChange}
                  className="mt-0.5 h-5 w-5 text-teal-600 rounded border-slate-300 focus:ring-teal-400"
                />
                <span className="text-slate-700">
                  I authorize my attorney to draft and send this demand letter on my behalf
                </span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-gradient-to-r from-slate-700 to-teal-600 text-white rounded-lg font-medium hover:from-slate-800 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            {submitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Submitting...
              </>
            ) : (
              <>
                Submit Intake Form
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </>
            )}
          </button>
          
          <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Your information will be securely transmitted to your attorney
          </div>
        </form>
      </div>
      {/* // Add the modal before the closing </div> tag at the end: */}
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
