import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { caseService, documentRequestService } from '../services/caseService';
import DocumentEditor from '../components/DocumentEditor';
import DuplicateFileModal from '../components/DuplicateFileModal';
import ClientUploadedModal from '../components/ClientUploadedModal';
import ConfirmModal from '../components/ConfirmModal';
import SidebarLayout from '../components/SidebarLayout';
import { toast } from '../components/Toast';

export default function CaseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const isParalegal = user?.role === 'paralegal';
  const [caseData, setCaseData] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [communications, setCommunications] = useState([]);
  const [activeTab, setActiveTab] = useState('details');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [expandedSections, setExpandedSections] = useState({});
  const [sectionContent, setSectionContent] = useState({});
  const [extractingAll, setExtractingAll] = useState(false);
  const [extractingSection, setExtractingSection] = useState(null);
  const [extractionStatus, setExtractionStatus] = useState('');
  const [editingTag, setEditingTag] = useState(null);
  const [tagInput, setTagInput] = useState('');
  const [savingSection, setSavingSection] = useState(null);
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [uploadingDraft, setUploadingDraft] = useState(false);
  const [draftMessage, setDraftMessage] = useState('');
  const [selectedDraft, setSelectedDraft] = useState(null);
  const fileInputRef = useRef(null);
  const draftFileInputRef = useRef(null);

  const [enabledDocuments, setEnabledDocuments] = useState([]);//changes made here
  const [disabledDocuments, setDisabledDocuments] = useState([]);

  // Add these state variables in CaseDetail component
  const [duplicateFile, setDuplicateFile] = useState(null);
  const [pendingUpload, setPendingUpload] = useState(null);

  // Add new state variables with the existing ones
  const [clientUploadedFile, setClientUploadedFile] = useState(null);
  const [pendingClientFileUpload, setPendingClientFileUpload] = useState(null);

  const [processingStatus, setProcessingStatus] = useState({ status: 'idle', ready_for_generation: false });
  // #4 — persist generation job to survive refresh
  const [generationJobId, setGenerationJobId] = useState(() => {
    return localStorage.getItem(`gen-job-${window.location.pathname}`) || null;
  });
  const [generationPolling, setGenerationPolling] = useState(false);

  const [approvingReady, setApprovingReady] = useState(false);

  // #3 — ConfirmModal state (replaces window.confirm)
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null });

  // #2 — tab switch guard
  const [pendingTab, setPendingTab] = useState(null);
  const [showTabGuard, setShowTabGuard] = useState(false);

  // #12 — bulk document selection
  const [selectedDocIds, setSelectedDocIds] = useState(new Set());
  const [bulkTag, setBulkTag] = useState('');
  const [showBulkTagDropdown, setShowBulkTagDropdown] = useState(false);

  // #13 — upload tag selector
  const [uploadTag, setUploadTag] = useState('');
  const [showUploadTagModal, setShowUploadTagModal] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);

  // #5 — AI extraction error state
  const [extractionError, setExtractionError] = useState('');
  const processingPollRef = useRef(null);
  const generationPollRef = useRef(null);



  const documentTags = [
    'Medical Records',
    'Police Report',
    'Insurance Documents',
    'Photos/Evidence',
    'Bills & Invoices',
    'Correspondence',
    'Legal Documents',
    'Other'
  ];
  const tagColors = {
    'Medical Records': 'bg-red-100 text-red-800 border-red-200',
    'Police Report': 'bg-blue-100 text-blue-800 border-blue-200',
    'Insurance Documents': 'bg-purple-100 text-purple-800 border-purple-200',
    'Photos/Evidence': 'bg-amber-100 text-amber-800 border-amber-200',
    'Bills & Invoices': 'bg-green-100 text-green-800 border-green-200',
    'Correspondence': 'bg-cyan-100 text-cyan-800 border-cyan-200',
    'Legal Documents': 'bg-teal-100 text-teal-800 border-teal-200',
    'Other': 'bg-gray-100 text-gray-800 border-gray-200',
  };

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [showDocRequestModal, setShowDocRequestModal] = useState(false);
  const [docRequestMessage, setDocRequestMessage] = useState('');
  const [sendingDocRequest, setSendingDocRequest] = useState(false);

  const sections = [
    {
      id: 'clientNarrative',
      title: "Client Narration",
      icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z',
      subtitle: "The client's narrative as provided during intake",
      hint: 'This narrative was submitted by the client and cannot be edited by the attorney.',
      readOnly: true
    },
    {
      id: 'plaintiffBiography',
      title: 'Plaintiff Biography',
      icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
      subtitle: 'Personal background, family, and employment details',
      hint: 'Include age, marital status, dependents, job title, responsibilities, and how the incident affected daily life'
    },
    {
      id: 'liabilityDescription',
      title: 'Liability & Accident Description',
      icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
      subtitle: 'Details of the incident and determining fault',
      hint: 'Include accident summary, road/weather conditions, witness information, and liability factors'
    },
    {
      id: 'injuryMedicalInfo',
      title: 'Injury & Medical Information',
      icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z',
      subtitle: 'Injuries sustained, treatment received, and prognosis',
      hint: 'Include list of injuries, first treatment date, medical facilities, procedures performed, and recovery outlook'
    },
    {
      id: 'damagesExpenses',
      title: 'Damages & Expenses',
      icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      subtitle: 'Financial impact including medical costs and lost wages',
      hint: 'Include total medical expenses, lost wages, out-of-pocket costs, and quality of life impact'
    },
    {
      id: 'settlementLegalInfo',
      title: 'Settlement & Legal Information',
      icon: 'M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3',
      subtitle: 'Prior communications and settlement expectations',
      hint: 'Include prior offers, communications with insurance, desired settlement amount, and legal representation details'
    },
  ];

  const GENERATION_STAGES = {
    case_classifier: { label: 'Classifying case type and parties', pct: 8 },
    legal_framework_builder: { label: 'Building legal framework and statutes', pct: 16 },
    negligence_checker: { label: 'Evaluating negligence under Texas law', pct: 24 },
    biography_analyst: { label: 'Drafting plaintiff biography', pct: 34 },
    liability_analyst: { label: 'Analyzing liability and fault', pct: 34 },
    medical_analyst: { label: 'Reviewing medical records and treatment', pct: 50 },
    damages_analyst: { label: 'Calculating economic and non-economic damages', pct: 60 },
    format_check: { label: 'Running format and quality checks', pct: 68 },
    section_reviewer: { label: 'Cross-checking section consistency', pct: 72 },
    quality_reviewer: { label: 'Scoring draft quality (0-100)', pct: 78 },
    adversarial_reviewer: { label: 'Defense perspective review', pct: 84 },
    intro_analyst: { label: 'Drafting opening paragraph', pct: 88 },
    demand_analyst: { label: 'Calculating settlement demand amount', pct: 92 },
    writer: { label: 'Polishing language and tone', pct: 95 },
    docx_generator: { label: 'Generating Word document', pct: 98 },
    memory_persist: { label: 'Finalizing and saving draft', pct: 100 },
  };

  const [generationProgress, setGenerationProgress] = useState({ pct: 0, label: '', stage: '' });
  const sseRef = useRef(null);

  useEffect(() => {
    loadCaseData();
  }, [id]);

  // Add this effect alongside the existing useEffect
  useEffect(() => {
    if (!id) return;

    const pollStatus = async () => {
      const status = await caseService.getProcessingStatus(id);
      setProcessingStatus(status);
    };

    pollStatus(); // immediate first check

    // Poll every 5 seconds while processing
    processingPollRef.current = setInterval(async () => {
      const status = await caseService.getProcessingStatus(id);
      setProcessingStatus(status);
      // Stop polling once ready
      if (status.status === 'ready' || status.status === 'idle') {
        clearInterval(processingPollRef.current);
      }
    }, 5000);

    return () => clearInterval(processingPollRef.current);
  }, [id]);

  // Auto-refresh when viewing documents tab
  // useEffect(() => {
  //   if (activeTab !== 'documents') return;

  //   // Poll for updates every 30 seconds
  //   const interval = setInterval(() => {
  //     loadCaseData();
  //   }, 30000); // 30 seconds

  //   return () => clearInterval(interval);
  // }, [activeTab, id]);

  const handleDownload = async (docId, fileName) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/cases/${id}/documents/${docId}/download`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      // Create temporary link and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;           // use original filename
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download error:', err);
      alert('Failed to download document. Please try again.');
    }
  };

  const handleOpenDraft = async (draft) => {
    if (draft.content) {
      setSelectedDraft(draft);
      return;
    }

    // AI-generated draft: fetch from S3 and convert to HTML
    if (draft.filePath) {
      try {
        setDraftMessage('Loading draft from storage...');
        const token = localStorage.getItem('token');
        // Use the download?format=docx endpoint which returns the raw DOCX bytes
        const response = await fetch(
          `/api/cases/${id}/drafts/${draft.id}/download?format=docx`,
          { headers: { 'Authorization': `Bearer ${token}` } }
        );
        if (!response.ok) throw new Error('Download failed');
        const blob = await response.blob();
        // Convert DOCX → HTML using mammoth
        const mammoth = await import('mammoth');
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const draftWithContent = { ...draft, content: result.value };
        setSelectedDraft(draftWithContent);
        setDraftMessage('');
      } catch (err) {
        console.error('Failed to load draft:', err);
        setDraftMessage('Failed to load draft content. Try downloading instead.');
      }
      return;
    }
    setSelectedDraft(draft);
  };

  const loadCaseData = async () => {
    try {
      const caseRes = await caseService.getCaseById(id);
      setCaseData(caseRes);
      setSectionContent({
        plaintiffBiography: caseRes?.plaintiffBiography || '',
        liabilityDescription: caseRes?.liabilityDescription || '',
        injuryMedicalInfo: caseRes?.injuryMedicalInfo || '',
        damagesExpenses: caseRes?.damagesExpenses || '',
        settlementLegalInfo: caseRes?.settlementLegalInfo || '',
        clientNarrative: caseRes?.clientNarrative || '',
      });

      const [docsResult, draftsResult, commsResult] = await Promise.allSettled([
        caseService.getCaseDocuments(id),
        caseService.getDemandDrafts(id),
        caseService.getCommunications(id),
      ]);

      if (docsResult.status === 'fulfilled') {//changes made here
        const docsData = docsResult.value;
        const allDocs = Array.isArray(docsData) ? docsData : (docsData?.documents || []);
        const enabled = allDocs.filter(d => d.enabled).sort((a, b) => {
          if (!a.exhibitLabel || !b.exhibitLabel) return 0;
          const charA = a.exhibitLabel.charAt(a.exhibitLabel.length - 1).charCodeAt(0);
          const charB = b.exhibitLabel.charAt(b.exhibitLabel.length - 1).charCodeAt(0);
          return charA - charB;
        });
        const disabled = allDocs.filter(d => !d.enabled);
        setEnabledDocuments(enabled);
        setDisabledDocuments(disabled);
      }
      if (draftsResult.status === 'fulfilled') {
        const draftsData = draftsResult.value;
        setDrafts(Array.isArray(draftsData) ? draftsData : (draftsData?.drafts || []));
      }
      if (commsResult.status === 'fulfilled') {
        const commsData = commsResult.value;
        setCommunications(Array.isArray(commsData) ? commsData : []);
        const intakeComm = Array.isArray(commsData)
          ? commsData.find(c => c.type === 'INTAKE_FORM_SUBMITTED')
          : null;

        if (intakeComm?.content) {
          // setClientStory(intakeComm.content);
        }
      }
    } catch (err) {
      console.error('Failed to load case data:', err);
    } finally {
      setLoading(false);
    }
  };

  // New functions
  const handleDisableDocument = async (docId) => {
    // if (!window.confirm("Are you sure you want to disable this document?\nIt will no longer be used in demand drafts.")) {
    //   return;
    // }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/cases/${id}/documents/${docId}/disable`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to disable');

      await loadCaseData();
    } catch (err) {
      console.error(err);
      alert('Failed to disable document');
    }
  };

  const handleEnableDocument = async (docId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/cases/${id}/documents/${docId}/enable`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to enable');

      await loadCaseData();
    } catch (err) {
      console.error(err);
      alert('Failed to enable document');
    }
  };

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  // #2 — guard tab switches against unsaved section edits
  const handleTabChange = (tabId) => {
    if (tabId === activeTab) return;
    const anyUnsaved = sections.some(s => !s.readOnly && hasUnsavedChanges(s.id));
    if (anyUnsaved) {
      setPendingTab(tabId);
      setShowTabGuard(true);
    } else {
      setActiveTab(tabId);
    }
  };

  const handleSectionChange = (sectionId, value) => {
    setSectionContent(prev => ({ ...prev, [sectionId]: value }));
  };

  const saveSection = async (sectionId) => {
    setSavingSection(sectionId);
    try {
      await caseService.updateCase(id, { [sectionId]: sectionContent[sectionId] });
      // #7 — only update caseData on confirmed success
      setCaseData(prev => ({ ...prev, [sectionId]: sectionContent[sectionId] }));
      toast.success('Section saved successfully');
    } catch (err) {
      console.error('Failed to save section:', err);
      // #7 — surface the error; leave sectionContent dirty so "Unsaved" badge stays
      toast.error('Failed to save. Your changes are preserved — try again.');
    } finally {
      setSavingSection(null);
    }
  };

  const resetSection = (sectionId) => {
    setSectionContent(prev => ({ ...prev, [sectionId]: caseData[sectionId] || '' }));
  };

  // #13 — trigger tag selection first, then upload
  const handleFileInputChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    setPendingFiles(files);
    setUploadTag('');
    setShowUploadTagModal(true);
    e.target.value = '';
  };

  const handleUploadWithTag = async () => {
    setShowUploadTagModal(false);
    const files = pendingFiles;
    setPendingFiles([]);
    for (const file of files) {
      try {
        const response = await caseService.uploadDocument(id, file, uploadTag || null);
        if (response.isDuplicate) { setPendingUpload({ file, tag: uploadTag || null }); setDuplicateFile(response.fileName); break; }
        if (response.isClientUploaded) { setPendingClientFileUpload({ file }); setClientUploadedFile(response.fileName); break; }
      } catch (err) { toast.error('Failed to upload: ' + (err.message || 'Unknown error')); }
    }
    await loadCaseData();
  };

  // Replace the handleFileUpload function:
  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    for (const file of files) {
      try {
        // First attempt - no override
        const response = await caseService.uploadDocument(id, file);

        // Check if duplicate (same folder)
        if (response.isDuplicate) {
          setPendingUpload({ file, tag: null });
          setDuplicateFile(response.fileName);
          break;
        }

        // Check if client uploaded (different folder - intake_documents)
        if (response.isClientUploaded) {
          setPendingClientFileUpload({ file });
          setClientUploadedFile(response.fileName);
          break;
        }

      } catch (err) {
        console.error('Failed to upload file:', err);
        alert('Failed to upload: ' + (err.message || 'Unknown error'));
      }
    }

    // Reset input
    e.target.value = '';

    // Refresh if any successful uploads
    if (!duplicateFile && !clientUploadedFile) {
      await loadCaseData();
    }
  };

  // Add handler for client uploaded file - ONLY RENAME allowed
  const handleRenameClientFile = async (newFileName) => {
    if (!pendingClientFileUpload) return;

    try {
      await caseService.uploadDocument(id, pendingClientFileUpload.file, null, false, newFileName);
      setClientUploadedFile(null);
      setPendingClientFileUpload(null);
      await loadCaseData();
    } catch (err) {
      console.error('Failed to rename and upload file:', err);
      alert('Failed to upload file with new name');
    }
  };

  // Add handler for cancel
  const handleCancelClientFile = () => {
    setClientUploadedFile(null);
    setPendingClientFileUpload(null);
  };


  // Add handler for override decision
  const handleOverrideFile = async () => {
    if (!pendingUpload) return;

    try {
      await caseService.uploadDocument(id, pendingUpload.file, pendingUpload.tag, true);
      setDuplicateFile(null);
      setPendingUpload(null);
      await loadCaseData();
    } catch (err) {
      console.error('Failed to override file:', err);
      alert('Failed to override file');
    }
  };

  // Add handler for rename decision
  const handleRenameFile = async (newFileName) => {
    if (!pendingUpload) return;

    try {
      await caseService.uploadDocument(id, pendingUpload.file, pendingUpload.tag, false, newFileName);
      setDuplicateFile(null);
      setPendingUpload(null);
      await loadCaseData();
    } catch (err) {
      console.error('Failed to rename and upload file:', err);
      alert('Failed to upload file with new name');
    }
  };

  // Add handler for cancel
  const handleCancelDuplicate = () => {
    setDuplicateFile(null);
    setPendingUpload(null);
  };

  const handleDeleteDocument = async (docId) => {
    try {
      // Optimistic UI: remove immediately
      setDocuments(prev => prev.filter(d => d.id !== docId));

      // Then actually delete and refresh real data
      await caseService.deleteDocument(id, docId);
      await loadCaseData();  // ← syncs exhibit labels

    } catch (err) {
      console.error('Failed to delete document:', err);
      alert('Failed to delete document');
      // Rollback optimistic update on error
      await loadCaseData();
    }
  };

  // #12 — bulk document operations
  const toggleDocSelection = (docId) => {
    setSelectedDocIds(prev => {
      const next = new Set(prev);
      next.has(docId) ? next.delete(docId) : next.add(docId);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedDocIds.size === enabledDocuments.length) {
      setSelectedDocIds(new Set());
    } else {
      setSelectedDocIds(new Set(enabledDocuments.map(d => d.id)));
    }
  };

  const handleBulkTag = async () => {
    if (!bulkTag || selectedDocIds.size === 0) return;
    const ids = [...selectedDocIds];
    await Promise.all(ids.map(docId => {
      const doc = enabledDocuments.find(d => d.id === docId);
      return caseService.updateDocumentTag(id, docId, bulkTag, doc?.exhibitLabel);
    }));
    setSelectedDocIds(new Set());
    setBulkTag('');
    setShowBulkTagDropdown(false);
    await loadCaseData();
    toast.success(`Tag updated for ${ids.length} document${ids.length > 1 ? 's' : ''}`);
  };

  const handleUpdateTag = async (docId, newTag, currentExhibitLabel) => {
    try {
      // Optimistic update: update both enabled and disabled lists immediately
      setEnabledDocuments(prev =>
        prev.map(d => d.id === docId ? { ...d, tag: newTag } : d)
      );
      setDisabledDocuments(prev =>
        prev.map(d => d.id === docId ? { ...d, tag: newTag } : d)
      );

      // Clear editing UI
      setEditingTag(null);
      setTagInput('');

      // Then save to backend
      await caseService.updateDocumentTag(id, docId, newTag, currentExhibitLabel);

      // Optional: reload to be 100% in sync (recommended)
      // await loadCaseData();

    } catch (err) {
      console.error('Failed to update tag:', err);
      alert('Failed to update tag. Changes reverted.');

      // Revert optimistic update on error (optional but good UX)
      await loadCaseData(); // safest way to revert
    }
  };

  const runAIExtractionAll = async () => {
    if (documents.length === 0) {
      setExtractionStatus('Please upload documents first before running AI extraction.');
      return;
    }

    setExtractingAll(true);
    setExtractionStatus('Analyzing all documents with AI...');
    setExtractionError(''); // #5

    try {
      const response = await fetch(`/api/ai/extract/${id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success) {
        setExtractionStatus(`Successfully extracted ${result.extracted_sections?.length || 0} sections!`);
        await loadCaseData();
        setTimeout(() => setExtractionStatus(''), 4000);
      } else {
        // #5 — surface failure clearly
        setExtractionError(result.message || 'AI extraction completed with warnings. Some sections may be empty.');
        setExtractionStatus('');
      }
    } catch (err) {
      console.error('AI extraction error:', err);
      // #5 — show actionable error
      setExtractionError('AI extraction failed. Check that your documents are in a supported format (PDF, DOCX, JPG) and try again.');
    } finally {
      setExtractingAll(false);
    }
  };

  const runAIExtractionSection = async (sectionId) => {
    if (documents.length === 0) {
      toast.warning('Please upload documents first.');
      return;
    }

    setExtractingSection(sectionId);

    try {
      const response = await fetch(`/api/ai/extract/${id}/${sectionId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      if (result.success && result.content) {
        setSectionContent(prev => ({ ...prev, [sectionId]: result.content }));
        setCaseData(prev => ({ ...prev, [sectionId]: result.content }));
        toast.success('Section extracted successfully');
      } else {
        // #5 — show per-section failure
        toast.error(result.message || 'Could not extract content for this section. Try uploading clearer documents.');
      }
    } catch (err) {
      console.error('Section AI extraction error:', err);
      toast.error('AI extraction failed for this section. Please try again.');
    } finally {
      setExtractingSection(null);
    }
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    try {
      const direction = 'OUTGOING';
      const type = 'ATTORNEY_MESSAGE';
      const caseRequisitionId = caseData?.requisitionId || null;

      const recipientName = caseData?.clientName || 'Client';
      const recipientEmail = caseData?.clientEmail || '';
      const response = await caseService.sendMessage(id, caseRequisitionId, message, direction, type, recipientName, recipientEmail);
      setCommunications(prev => [response, ...prev]);
      setMessage('');
      await loadCaseData(); // Refresh to get any updates related to the message
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const sendDocumentRequest = async () => {
    if (!caseData?.clientEmail) {
      alert('No client email associated with this case. Please update case details first.');
      return;
    }

    setSendingDocRequest(true);
    try {
      const response = await documentRequestService.createDocumentRequest(
        id,
        caseData?.requisitionId,
        caseData?.clientName || 'Client',
        caseData?.clientEmail,
        docRequestMessage
      );

      if (response.data) {
        await loadCaseData();
        setShowDocRequestModal(false);
        setDocRequestMessage('');
      }
    } catch (err) {
      console.error('Failed to send document request:', err);
      alert('Failed to send document request. Please try again.');
    } finally {
      setSendingDocRequest(false);
    }
  };

  // #6 — Cancel generation
  const handleCancelGeneration = () => {
    clearInterval(generationPollRef.current);
    setGeneratingDraft(false);
    setGenerationProgress({ pct: 0, label: '', stage: '' });
    setGenerationJobId(null);
    localStorage.removeItem(`gen-job-${window.location.pathname}`);
    setDraftMessage('Generation cancelled.');
    setTimeout(() => setDraftMessage(''), 3000);
  };

  const handleGenerateDemandDraft = async () => {
    if (!processingStatus.ready_for_generation) {
      setDraftMessage('Documents are still being processed. Please wait...');
      return;
    }

    // #10 — warn if sections are mostly empty
    const editableSections = sections.filter(s => !s.readOnly);
    const filledCount = editableSections.filter(s => (sectionContent[s.id] || '').length > 50).length;
    if (filledCount < 2) {
      setConfirmModal({
        isOpen: true,
        title: 'Case sections are mostly empty',
        message: `Only ${filledCount} of ${editableSections.length} sections have content. The generated draft quality will be significantly reduced. Consider filling sections manually or using "AI Extract All" first. Continue anyway?`,
        danger: false,
        confirmLabel: 'Generate anyway',
        onConfirm: () => { setConfirmModal(m => ({ ...m, isOpen: false })); startGeneration(); },
      });
      return;
    }

    startGeneration();
  };

  const startGeneration = async () => {
    setGeneratingDraft(true);
    setGenerationProgress({ pct: 2, label: 'Starting AI agents...', stage: 'init' });
    setDraftMessage('');

    try {
      const requisitionId = caseData?.requisitionId;
      if (!requisitionId) throw new Error('Requisition ID not found');

      const token = localStorage.getItem('token');
      const response = await fetch(`/api/cases/${id}/generate-demand-draft`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          case_id: requisitionId,
          claimant_name: caseData?.clientName || '',
          accident_date: caseData?.incidentDate || '',
          s3_output_prefix: `placeholder`,  // Java will override this
          java_callback_url: `${window.location.origin}/api/internal/generation-callback`,
        }),
      });

      if (!response.ok) throw new Error(`Backend error: ${response.status}`);
      const apiResponse = await response.json();
      if (!apiResponse.success) throw new Error(apiResponse.error || 'Generation failed to start');

      const result = apiResponse.data || apiResponse;
      const jobId = result?.job_id || result?.data?.job_id;
      if (!jobId) throw new Error('No job_id returned');

      setGenerationJobId(jobId);
      // #4 — persist to survive refresh
      localStorage.setItem(`gen-job-${window.location.pathname}`, jobId);
      setGenerationProgress({ pct: 5, label: 'AI agents are working on your case...', stage: 'queued' });

      // Connect to SSE stream from Python via the Java proxy
      // Note: the SSE endpoint is on the Python service at :8003
      // Java proxies /api/cases/{id}/generation-status/{jobId} for polling
      // For SSE we poll every 3 seconds via the existing generation-status endpoint
      // (SSE would require Java to proxy the stream, which is a bigger change)
      // Use polling with rich stage messages instead:

      clearInterval(generationPollRef.current);
      generationPollRef.current = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/cases/${id}/generation-status/${jobId}`, {
            headers: { 'Authorization': `Bearer ${token}` },
          });
          const statusData = await statusRes.json();
          const inner = statusData?.data || statusData;
          const status = inner?.status;
          const stage = inner?.current_stage || '';

          if (stage && GENERATION_STAGES[stage]) {
            const s = GENERATION_STAGES[stage];
            setGenerationProgress({ pct: s.pct, label: s.label, stage });
          }

          if (status === 'completed') {
            clearInterval(generationPollRef.current);
            localStorage.removeItem(`gen-job-${window.location.pathname}`); // #4
            setGenerationProgress({ pct: 100, label: 'Demand draft ready!', stage: 'done' });
            setGeneratingDraft(false);
            setDraftMessage('✅ Demand draft generated successfully!');
            await loadCaseData();
            setTimeout(() => { setDraftMessage(''); setGenerationProgress({ pct: 0, label: '', stage: '' }); }, 4000);
          } else if (status === 'failed') {
            clearInterval(generationPollRef.current);
            localStorage.removeItem(`gen-job-${window.location.pathname}`); // #4
            setGeneratingDraft(false);
            setGenerationProgress({ pct: 0, label: '', stage: '' });
            setDraftMessage(`❌ Generation failed: ${inner?.error || 'Check that all documents are in a supported format and try again.'}`);
          }
        } catch (err) {
          console.error('Polling error:', err);
        }
      }, 3000);

    } catch (err) {
      console.error('Generate error:', err);
      setDraftMessage(`❌ ${err.message}`);
      setGeneratingDraft(false);
      setGenerationProgress({ pct: 0, label: '', stage: '' });
    }
  };
  // Clean up on unmount
  useEffect(() => () => {
    clearInterval(generationPollRef.current);
    clearInterval(processingPollRef.current);
  }, []);


  const handleUploadDraft = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDraft(true);
    setDraftMessage('Uploading demand draft...');

    try {
      await caseService.uploadDemandDraft(id, file);
      await loadCaseData();
      setDraftMessage('Demand draft uploaded successfully!');
    } catch (err) {
      console.error('Draft upload error:', err);
      setDraftMessage('Failed to upload draft. Please try again.');
    } finally {
      setUploadingDraft(false);
      e.target.value = '';
      setTimeout(() => setDraftMessage(''), 3000);
    }
  };

  const handleApproveForDemand = async () => {
    setConfirmModal({
      isOpen: true,
      title: 'Mark as Ready for Demand?',
      message: 'This confirms all documents and case details are complete. The attorney will be notified to generate the demand letter.',
      confirmLabel: 'Approve',
      danger: false,
      onConfirm: async () => {
        setConfirmModal(m => ({ ...m, isOpen: false }));
        setApprovingReady(true);
        try {
          await caseService.updateCase(id, { status: 'DRAFT_READY' });
          setCaseData(prev => ({ ...prev, status: 'DRAFT_READY' }));
          toast.success('Case marked as Ready for Demand.');
        } catch {
          toast.error('Failed to update case status. Please try again.');
        } finally {
          setApprovingReady(false);
        }
      },
    });
  };

  const handleDeleteDraft = (draftId) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete this draft?',
      message: 'This demand draft will be permanently deleted and cannot be recovered.',
      danger: true,
      confirmLabel: 'Delete Draft',
      onConfirm: async () => {
        setConfirmModal(m => ({ ...m, isOpen: false }));
        try {
          await caseService.deleteDemandDraft(id, draftId);
          setDrafts(prev => prev.filter(d => d.id !== draftId));
          toast.success('Draft deleted.');
        } catch (err) {
          toast.error('Failed to delete draft. Please try again.');
        }
      },
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      AWAITING_CLIENT: 'bg-amber-50 text-amber-700 border border-amber-200',
      IN_PROGRESS: 'bg-sky-50 text-sky-700 border border-sky-200',
      DRAFT_READY: 'bg-teal-50 text-teal-700 border border-teal-200',
      COMPLETED: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    };
    const labels = {
      AWAITING_CLIENT: 'Awaiting Client',
      IN_PROGRESS: 'In Progress',
      DRAFT_READY: 'Draft Ready',
      COMPLETED: 'Completed',
    };
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[status] || 'bg-slate-100 text-slate-600'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const canPreviewDocument = (contentType) => {
    if (!contentType) return false;
    const previewable = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp',
      'image/tiff',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ];
    return previewable.includes(contentType);
  };

  // 1. UPDATE the openDocumentPreview function (around line 570):
  const openDocumentPreview = async (doc) => {
    setPreviewDoc(doc);
    setPreviewLoading(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`/api/cases/${id}/documents/${doc.id}/download`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Preview failed: ${response.status} - ${errorText}`);
      }

      const blob = await response.blob();

      // Handle Word documents differently - convert to HTML using mammoth
      if (isWordDocument(doc.contentType)) {
        const mammoth = await import('mammoth');
        const arrayBuffer = await blob.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });

        setPreviewDoc({
          ...doc,
          htmlContent: result.value,  // HTML content for Word docs
          isWordDoc: true,
        });
      } else {
        // For PDFs and images, use blob URL
        const blobUrl = URL.createObjectURL(blob);
        setPreviewDoc({
          ...doc,
          previewUrl: blobUrl,
        });
      }

    } catch (error) {
      console.error('Failed to load document preview:', error);
      alert('Failed to load preview: ' + error.message);
    } finally {
      setPreviewLoading(false);
    }
  };

  const isWordDocument = (contentType) => {
    return contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      || contentType === 'application/msword';
  };

  const isImageDocument = (contentType) => {
    return contentType?.startsWith('image/');
  };

  const isPdfDocument = (contentType) => {
    return contentType === 'application/pdf';
  };

  const closePreview = () => {
    setPreviewDoc(null);
    setPreviewLoading(false);
  };

  const getSectionCompleteness = (sectionId) => {
    const content = sectionContent[sectionId] || '';
    if (!content) return 'empty';
    if (content.length < 50) return 'partial';
    return 'complete';
  };

  const hasUnsavedChanges = (sectionId) => {
    return sectionContent[sectionId] !== (caseData?.[sectionId] || '');
  };

  const getCommunicationIcon = (type) => {
    switch (type) {
      case 'INTAKE_LINK_SENT':
        return 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z';
      case 'INTAKE_FORM_SUBMITTED':
      case 'FORM_SUBMITTED':
        return 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'DOCUMENT_REQUEST':
      case 'DOCUMENT_REQUEST_SENT':
        return 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z';
      case 'DOCUMENT_REQUEST_SUBMITTED':
        return 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'MESSAGE_SENT':
      case 'MESSAGE_RECEIVED':
      case 'ATTORNEY_MESSAGE':
        return 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z';
      case 'DOCUMENT_RECEIVED':
        return 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12';
      case 'STATUS_UPDATE':
        return 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z';
      case 'DRAFT_SHARED':
        return 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z';
      default:
        return 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z';
    }
  };

  const isOutgoing = (type) => {
    return ['INTAKE_LINK_SENT', 'MESSAGE_SENT', 'DOCUMENT_REQUEST', 'DOCUMENT_REQUEST_SENT', 'DRAFT_SHARED', 'STATUS_UPDATE', 'ATTORNEY_MESSAGE'].includes(type);
  };

  const getCommunicationLabel = (type) => {
    switch (type) {
      case 'INTAKE_LINK_SENT': return 'Intake Form Sent';
      case 'INTAKE_FORM_SUBMITTED': return 'Form Submitted';
      case 'DOCUMENT_REQUEST': return 'Document Request';
      case 'DOCUMENT_REQUEST_SENT': return 'Document Request Sent';
      case 'DOCUMENT_REQUEST_SUBMITTED': return 'Documents Submitted';
      case 'DOCUMENT_RECEIVED': return 'Document Received';
      case 'MESSAGE_SENT': return 'Message Sent';
      case 'MESSAGE_RECEIVED': return 'Message Received';
      case 'ATTORNEY_MESSAGE': return 'Attorney Message';
      case 'STATUS_UPDATE': return 'Status Update';
      case 'DRAFT_SHARED': return 'Draft Shared';
      default: return type || 'Communication';
    }
  };

  const baseBreadcrumb = [
    { label: 'Dashboard', href: '/dashboard' },
    { label: 'All Cases', href: '/cases' },
  ]

  if (loading) {
    return (
      <SidebarLayout breadcrumb={[...baseBreadcrumb, { label: 'Loading...' }]}>
        <div className="flex items-center justify-center py-40">
          <div className="flex flex-col items-center">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-slate-200 rounded-full"></div>
              <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-teal-500 border-r-teal-300 rounded-full animate-spin"></div>
              <div className="absolute top-2 left-2 w-12 h-12 border-4 border-transparent border-t-teal-400 border-r-teal-200 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}></div>
            </div>
            <p className="mt-6 text-slate-700 font-semibold text-lg">Loading Case Details</p>
            <p className="mt-1 text-slate-500 text-sm">Please wait while we fetch your case information...</p>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  if (!caseData) {
    return (
      <SidebarLayout breadcrumb={[...baseBreadcrumb, { label: 'Case Not Found' }]}>
        <div className="flex items-center justify-center py-40">
          <div className="bg-white/60 backdrop-blur-sm rounded-xl shadow-sm p-8 text-center border border-white/80 max-w-md">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <p className="text-slate-800 text-lg font-semibold mb-2">Case Not Found</p>
            <p className="text-slate-500 mb-6">The requested case could not be located.</p>
            <Link to="/cases" className="inline-flex items-center px-5 py-2.5 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition-colors">
              Back to All Cases
            </Link>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout breadcrumb={[
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'All Cases', href: '/cases' },
      { label: caseData.caseName },
    ]}>
      {/* Hidden file input — always present */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.tiff,.bmp"
      />

      <div className="max-w-7xl mx-auto px-4 py-6">

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-6">
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-4">
                <h1 className="text-2xl font-bold text-slate-800">{caseData.caseName}</h1>
                {getStatusBadge(caseData.status)}
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-slate-500 mb-1 text-xs font-medium uppercase tracking-wide">Case ID</p>
                  <p className="font-semibold text-slate-800">{caseData.requisitionId}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-slate-500 mb-1 text-xs font-medium uppercase tracking-wide">Client</p>
                  <p className="font-semibold text-slate-800">{caseData.clientName}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-slate-500 mb-1 text-xs font-medium uppercase tracking-wide">Incident Type</p>
                  <p className="font-semibold text-slate-800">{caseData.incidentType || 'Motor Vehicle'}</p>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <p className="text-slate-500 mb-1 text-xs font-medium uppercase tracking-wide">Created</p>
                  <p className="font-semibold text-slate-800">{formatDate(caseData.createdAt)}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={runAIExtractionAll}
                disabled={extractingAll || extractingSection}
                className="px-4 py-2.5 bg-gradient-to-r from-teal-600 to-teal-500 text-white rounded-lg hover:from-teal-700 hover:to-teal-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all font-medium shadow-sm"
              >
                {extractingAll ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    Extracting...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    AI Extract All
                  </>
                )}
              </button>

              {/* Paralegal only — approve case for demand generation */}
              {isParalegal && caseData.status !== 'DRAFT_READY' && caseData.status !== 'COMPLETED' && (
                <button
                  onClick={handleApproveForDemand}
                  disabled={approvingReady}
                  className="px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all font-medium shadow-sm"
                >
                  {approvingReady ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Approving...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Approve for Demand
                    </>
                  )}
                </button>
              )}

              {/* Attorney only — generate demand draft directly */}
              {!isParalegal && (
                <button className="px-4 py-2.5 bg-white text-slate-700 rounded-lg hover:bg-slate-50 flex items-center justify-center gap-2 transition-all border border-slate-300 font-medium">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Generate Demand Draft
                </button>
              )}

              {/* Paralegal — can see generate button but cannot act on it */}
              {isParalegal && (
                <button
                  disabled
                  title="Only the attorney can generate the demand draft"
                  className="px-4 py-2.5 bg-slate-100 text-slate-400 rounded-lg flex items-center justify-center gap-2 border border-slate-200 font-medium cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Generate Demand Draft
                </button>
              )}
            </div>
          </div>

          {extractionStatus && (
            <div className={`mt-4 p-4 rounded-lg border ${extractingAll ? 'bg-teal-50 border-teal-200' : 'bg-emerald-50 border-emerald-200'}`}>
              <div className="flex items-center">
                {extractingAll ? (
                  <div className="w-5 h-5 border-2 border-teal-300 border-t-teal-600 rounded-full animate-spin mr-3"></div>
                ) : (
                  <svg className="w-5 h-5 text-emerald-600 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                <p className={extractingAll ? 'text-teal-700' : 'text-emerald-700'}>{extractionStatus}</p>
              </div>
            </div>
          )}

          {/* #5 — AI extraction error banner */}
          {extractionError && (
            <div className="mt-4 p-4 rounded-lg border bg-red-50 border-red-200 flex items-start gap-3">
              <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <p className="text-red-700 font-medium text-sm">AI Extraction Failed</p>
                <p className="text-red-600 text-sm mt-0.5">{extractionError}</p>
              </div>
              <button onClick={() => setExtractionError('')} className="text-red-400 hover:text-red-600 text-sm">✕</button>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="border-b border-slate-200 bg-gradient-to-r from-slate-50 to-teal-50/30">
            <nav className="flex overflow-x-auto">
              {[
                { id: 'details', label: 'Case Details', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
                { id: 'documents', label: 'Documents', icon: 'M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z', count: enabledDocuments.length },
                { id: 'drafts', label: 'Demand Drafts', icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z', count: drafts.length },
                { id: 'communication', label: 'Communication', icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z', count: communications.length },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex items-center px-6 py-4 font-medium text-sm border-b-2 transition-all whitespace-nowrap ${activeTab === tab.id
                      ? 'border-teal-500 text-teal-600 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-white/50'
                    }`}
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={tab.icon} />
                  </svg>
                  {tab.label}
                  {tab.count > 0 && (
                    <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold ${activeTab === tab.id ? 'bg-teal-100 text-teal-700' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'details' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">Case Information</h2>
                    <p className="text-slate-500 text-sm mt-1">Complete each section manually or use AI to extract from uploaded documents</p>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2.5 bg-white text-slate-700 rounded-lg hover:bg-slate-50 flex items-center transition-colors border border-slate-300 font-medium"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Upload Documents
                  </button>
                </div>

                {/* The bottom section is commented and used same logic of plaintiff Biography by applying a condition readonly. */}
                {/*caseData?.clientNarrative && (
                  <div className="border rounded-xl overflow-hidden shadow-sm ring-1 ring-purple-100 mb-4">
                    <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-teal-50">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br from-purple-500 to-purple-600 shadow-md">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-slate-800">Client's Own Story</h3>
                            <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">From Intake</span>
                          </div>
                          <p className="text-sm text-slate-500">The client's narrative as provided during intake</p>
                        </div>
                      </div>
                    </div>
                    <div className="p-5 bg-white border-t border-slate-100">
                      <div className="bg-purple-50/50 rounded-lg p-4 border border-purple-100">
                        <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{caseData.clientNarrative}</p>
                      </div>
                      <p className="text-xs text-slate-400 mt-3">This narrative was submitted by the client and cannot be edited here. Use it to inform the sections below.</p>
                    </div>
                  </div>
                )*/}

                {sections.map(section => {
                  const completeness = getSectionCompleteness(section.id);
                  const isExtractingThis = extractingSection === section.id;
                  const isSavingThis = savingSection === section.id;
                  const hasChanges = hasUnsavedChanges(section.id);

                  return (
                    <div
                      key={section.id}
                      className={`border rounded-xl overflow-hidden transition-all ${expandedSections[section.id] ? 'shadow-md ring-1 ring-teal-100' : 'hover:shadow-sm hover:border-slate-300'
                        }`}
                    >
                      <div
                        className={`flex items-center justify-between p-4 cursor-pointer transition-colors ${expandedSections[section.id] ? 'bg-gradient-to-r from-teal-50 to-slate-50' : 'bg-slate-50 hover:bg-slate-100'
                          }`}
                        onClick={() => toggleSection(section.id)}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${expandedSections[section.id]
                              ? 'bg-gradient-to-br from-teal-500 to-teal-600 shadow-md'
                              : 'bg-slate-600'
                            }`}>
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={section.icon} />
                            </svg>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-slate-800">{section.title}</h3>
                              {section.readOnly && (
                                <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">Read Only</span>
                              )}
                              {!section.readOnly && completeness === 'complete' && (
                                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">Complete</span>
                              )}
                              {!section.readOnly && completeness === 'partial' && (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">In Progress</span>
                              )}
                              {hasChanges && expandedSections[section.id] && (
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">Unsaved</span>
                              )}
                            </div>
                            <p className="text-sm text-slate-500">{section.subtitle}</p>
                          </div>
                        </div>
                        <svg
                          className={`w-5 h-5 text-slate-400 transition-transform ${expandedSections[section.id] ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>

                      {expandedSections[section.id] && (
                        <div className="p-5 bg-white border-t border-slate-100">
                          <div className="bg-gradient-to-r from-slate-50 to-teal-50/30 border border-slate-200 rounded-lg p-3 mb-4">
                            <div className="flex items-start gap-2">
                              <svg className="w-4 h-4 text-teal-500 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <p className="text-sm text-slate-600">{section.hint}</p>
                            </div>
                          </div>
                          {section.readOnly ? (
                            <div className="w-full min-h-[10rem] px-4 py-3 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 overflow-auto whitespace-pre-wrap">
                              {sectionContent[section.id] || 'No content available.'}
                            </div>
                          ) : (
                            <textarea
                              value={sectionContent[section.id] || ''}
                              onChange={(e) => handleSectionChange(section.id, e.target.value)}
                              placeholder={`Enter ${section.title.toLowerCase()} details here or use AI extraction...`}
                              className="w-full h-40 px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent resize-y text-slate-700 placeholder-slate-400 transition-all"
                            />
                          )}

                          {!section.readOnly && (
                            <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
                              <div className="text-xs text-slate-400">
                                {hasChanges ? 'You have unsaved changes' : 'All changes saved'}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => resetSection(section.id)}
                                  disabled={!hasChanges}
                                  className="px-3 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                  </svg>
                                  Reset
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    runAIExtractionSection(section.id);
                                  }}
                                  disabled={isExtractingThis || extractingAll || documents.length === 0}
                                  className="px-3 py-2 bg-teal-50 text-teal-700 hover:bg-teal-100 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed border border-teal-200"
                                >
                                  {isExtractingThis ? (
                                    <>
                                      <div className="w-4 h-4 border-2 border-teal-300 border-t-teal-600 rounded-full animate-spin"></div>
                                      Extracting...
                                    </>
                                  ) : (
                                    <>
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                      </svg>
                                      AI Extract
                                    </>
                                  )}
                                </button>
                                <button
                                  onClick={() => saveSection(section.id)}
                                  disabled={!hasChanges || isSavingThis}
                                  className="px-4 py-2 bg-slate-700 text-white hover:bg-slate-600 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  {isSavingThis ? (
                                    <>
                                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                      Saving...
                                    </>
                                  ) : (
                                    <>
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                      </svg>
                                      Save
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'documents' && (
              <div>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-800">Case Documents</h2>
                    <p className="text-sm text-slate-500 mt-1">
                      Upload and manage documents for AI extraction and demand drafts
                    </p>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center px-5 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors font-medium shadow-sm"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Upload New Document
                  </button>
                </div>

                {/* #12 — Bulk actions bar */}
                {selectedDocIds.size > 0 && (
                  <div className="mb-4 px-4 py-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center gap-3">
                    <span className="text-sm font-medium text-teal-700">{selectedDocIds.size} selected</span>
                    <div className="relative">
                      <button
                        onClick={() => setShowBulkTagDropdown(v => !v)}
                        className="px-3 py-1.5 bg-white border border-teal-200 rounded-lg text-sm text-teal-700 hover:bg-teal-50 flex items-center gap-2"
                      >
                        Bulk tag
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      </button>
                      {showBulkTagDropdown && (
                        <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg z-20 py-1">
                          {documentTags.map(t => (
                            <button key={t} onClick={() => { setBulkTag(t); handleBulkTag(); setShowBulkTagDropdown(false); }} className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50">{t}</button>
                          ))}
                        </div>
                      )}
                    </div>
                    <button onClick={() => setSelectedDocIds(new Set())} className="ml-auto text-xs text-teal-500 hover:text-teal-700">Clear selection</button>
                  </div>
                )}

                {/* Enabled Documents */}
                <h3 className="text-lg font-semibold mt-8 mb-4 text-emerald-700">
                  Included in Draft ({enabledDocuments.length})
                </h3>

                {enabledDocuments.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-300 mb-12">
                    <svg className="w-16 h-16 mx-auto text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <p className="mt-4 text-slate-600 font-medium">No enabled documents yet</p>
                    <p className="mt-2 text-sm text-slate-500">Newly uploaded documents appear here automatically</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg mb-12">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-4 py-3 w-10">
                            <input type="checkbox" className="rounded border-slate-300 text-teal-600"
                              checked={selectedDocIds.size === enabledDocuments.length && enabledDocuments.length > 0}
                              onChange={toggleSelectAll}
                            />
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Document Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Tag
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Upload Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Size
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Exhibit
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-200">
                        {enabledDocuments.map((doc) => (
                          <tr key={doc.id} className={`hover:bg-slate-50 transition-colors ${selectedDocIds.has(doc.id) ? 'bg-teal-50/50' : ''}`}>
                            <td className="px-4 py-4 w-10">
                              <input type="checkbox" className="rounded border-slate-300 text-teal-600"
                                checked={selectedDocIds.has(doc.id)}
                                onChange={() => toggleDocSelection(doc.id)}
                              />
                            </td>
                            <td className="px-6 py-4 max-w-sm">
                              <div className="flex items-start gap-3">
                                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                                  <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-slate-900 truncate">
                                    {doc.originalFileName}
                                  </p>
                                  {doc.aiSummary ? (
                                    <div className="mt-2 bg-teal-50/60 border border-teal-100 rounded-md px-2.5 py-2">
                                      <span className="inline-block text-[10px] font-bold bg-teal-600 text-white px-1.5 py-0.5 rounded uppercase tracking-wide leading-none mb-1.5">
                                        AI Summary
                                      </span>
                                      <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
                                        {doc.aiSummary}
                                      </p>
                                    </div>
                                  ) : (
                                    <p className="mt-1.5 text-xs text-slate-400 italic">
                                      No summary yet — run AI Extract to generate
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* === Tag Column - Exact logic from your previous code === */}
                            <td className="px-6 py-4 whitespace-nowrap">
                              {editingTag === doc.id ? (
                                <div className="flex items-center gap-2">
                                  <select
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    className="text-sm border border-slate-300 rounded px-2 py-1 focus:ring-teal-500 focus:border-teal-500"
                                  >
                                    <option value="">Select tag...</option>
                                    {documentTags.map(t => (
                                      <option key={t} value={t}>{t}</option>
                                    ))}
                                  </select>
                                  <button
                                    onClick={() => handleUpdateTag(doc.id, tagInput, doc.exhibitLabel)}
                                    className="p-1 text-green-600 hover:text-green-800"
                                    title="Save"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => { setEditingTag(null); setTagInput(''); }}
                                    className="p-1 text-slate-500 hover:text-slate-700"
                                    title="Cancel"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                </div>
                              ) : (
                                <>
                                  {doc.tag ? (
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${tagColors[doc.tag] || 'bg-gray-100 text-gray-800 border-gray-200'
                                        }`}
                                    >
                                      {doc.tag}
                                    </span>
                                  ) : (
                                    <span className="text-sm text-slate-400 italic">No tag</span>
                                  )}
                                  <button
                                    onClick={() => { setEditingTag(doc.id); setTagInput(doc.tag || ''); }}
                                    className="ml-2 text-xs text-teal-600 hover:text-teal-800"
                                  >
                                    Edit tag
                                  </button>
                                </>
                              )}
                            </td>

                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                              {formatDate(doc.uploadedAt)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                              {formatFileSize(doc.fileSize)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                {doc.exhibitLabel || '-'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center justify-end gap-2">
                                {canPreviewDocument(doc.contentType) && (
                                  <button
                                    onClick={() => openDocumentPreview(doc)}
                                    className="p-1.5 text-slate-500 hover:text-teal-600 rounded hover:bg-teal-50 transition-colors"
                                    title="Preview"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDownload(doc.id, doc.originalFileName)}
                                  className="p-1.5 text-slate-500 hover:text-teal-600 rounded hover:bg-teal-50 transition-colors"
                                  title="Download"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => handleDisableDocument(doc.id)}
                                  className="p-1.5 text-slate-500 hover:text-amber-600 rounded hover:bg-amber-50 transition-colors"
                                  title="Disable document (remove from demand drafts)"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Disabled Documents */}
                <h3 className="text-lg font-semibold mt-10 mb-4 text-slate-500">
                  Excluded from Draft ({disabledDocuments.length})
                </h3>

                {disabledDocuments.length === 0 ? (
                  <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-300">
                    <p className="text-slate-500">No disabled documents</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="min-w-full divide-y divide-slate-200">
                      <thead className="bg-slate-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Document Name
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Tag
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Upload Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Size
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Exhibit
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-200">
                        {disabledDocuments.map((doc) => (
                          <tr key={doc.id} className="hover:bg-slate-50 transition-colors opacity-75">
                            <td className="px-6 py-4 max-w-sm">
                              <div className="flex items-start gap-3">
                                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                                  <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-slate-700 truncate">
                                    {doc.originalFileName}
                                  </p>
                                  {doc.aiSummary ? (
                                    <div className="mt-2 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2">
                                      <span className="inline-block text-[10px] font-bold bg-slate-400 text-white px-1.5 py-0.5 rounded uppercase tracking-wide leading-none mb-1.5">
                                        AI Summary
                                      </span>
                                      <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                                        {doc.aiSummary}
                                      </p>
                                    </div>
                                  ) : (
                                    <p className="mt-1.5 text-xs text-slate-400 italic">
                                      No summary yet
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* === Tag Column - Exact same logic as previous code === */}
                            <td className="px-6 py-4 whitespace-nowrap">
                              {editingTag === doc.id ? (
                                <div className="flex items-center gap-2">
                                  <select
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    className="text-sm border border-slate-300 rounded px-2 py-1 focus:ring-teal-500 focus:border-teal-500"
                                  >
                                    <option value="">Select tag...</option>
                                    {documentTags.map(t => (
                                      <option key={t} value={t}>{t}</option>
                                    ))}
                                  </select>
                                  <button
                                    onClick={() => handleUpdateTag(doc.id, tagInput, doc.exhibitLabel)}
                                    className="p-1 text-green-600 hover:text-green-800"
                                    title="Save"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => { setEditingTag(null); setTagInput(''); }}
                                    className="p-1 text-slate-500 hover:text-slate-700"
                                    title="Cancel"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                </div>
                              ) : (
                                <>
                                  {doc.tag ? (
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${tagColors[doc.tag] || 'bg-gray-100 text-gray-800 border-gray-200'
                                        }`}
                                    >
                                      {doc.tag}
                                    </span>
                                  ) : (
                                    <span className="text-sm text-slate-400 italic">No tag</span>
                                  )}
                                  {/* <button
                                    onClick={() => { setEditingTag(doc.id); setTagInput(doc.tag || ''); }}
                                    className="ml-2 text-xs text-teal-600 hover:text-teal-800"
                                  >
                                    Edit tag
                                  </button> */}
                                </>
                              )}
                            </td>

                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                              {formatDate(doc.uploadedAt)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                              {formatFileSize(doc.fileSize)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="text-sm text-slate-400">-</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center justify-end gap-2">
                                {canPreviewDocument(doc.contentType) && (
                                  <button
                                    onClick={() => openDocumentPreview(doc)}
                                    className="p-1.5 text-slate-400 hover:text-teal-500 rounded hover:bg-teal-50 transition-colors"
                                    title="Preview"
                                  >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDownload(doc.id, doc.originalFileName)}
                                  className="p-1.5 text-slate-400 hover:text-teal-500 rounded hover:bg-teal-50 transition-colors"
                                  title="Download"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => handleEnableDocument(doc.id)}
                                  className="p-1.5 text-slate-400 hover:text-emerald-600 rounded hover:bg-emerald-50 transition-colors"
                                  title="Enable document (add back to demand drafts)"
                                >
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'drafts' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">Demand Drafts</h2>
                    <p className="text-slate-500 text-sm mt-1">Generate or upload demand letters</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      ref={draftFileInputRef}
                      onChange={handleUploadDraft}
                      accept=".pdf,.doc,.docx,.txt"
                      className="hidden"
                    />
                    <button
                      onClick={() => draftFileInputRef.current?.click()}
                      disabled={uploadingDraft}
                      className="px-4 py-2.5 bg-white text-slate-700 rounded-lg hover:bg-slate-50 flex items-center transition-colors font-medium border border-slate-200 disabled:opacity-50"
                    >
                      {uploadingDraft ? (
                        <>
                          <div className="w-5 h-5 mr-2 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin"></div>
                          Uploading...
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          Upload Draft
                        </>
                      )}
                    </button>

                    {/* #6 — Cancel generation button */}
                    {generatingDraft && (
                      <button
                        onClick={handleCancelGeneration}
                        className="px-4 py-2.5 bg-white text-red-600 border border-red-200 rounded-lg hover:bg-red-50 flex items-center gap-2 transition-colors font-medium"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Cancel
                      </button>
                    )}
                    <button
                      onClick={handleGenerateDemandDraft}
                      disabled={generatingDraft || !processingStatus.ready_for_generation}
                      title={!processingStatus.ready_for_generation ? 'Waiting for documents to finish processing…' : ''}
                      className="px-4 py-2.5 bg-gradient-to-r from-slate-700 to-teal-600 text-white rounded-lg hover:from-slate-600 hover:to-teal-500 flex items-center transition-all font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {generatingDraft ? (
                        <>
                          <div className="w-5 h-5 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          {generationPolling ? 'Generating…' : 'Starting…'}
                        </>
                      ) : !processingStatus.ready_for_generation && processingStatus.status === 'processing' ? (
                        <>
                          <div className="w-5 h-5 mr-2 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          Processing documents… ({processingStatus.processed || 0}/{processingStatus.total || '?'})
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          Generate Demand Draft
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {generatingDraft && (
                  <div className="mb-6 p-5 bg-gradient-to-br from-teal-50 to-slate-50 border border-teal-200 rounded-xl">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-8 h-8 border-3 border-teal-200 border-t-teal-600 rounded-full animate-spin flex-shrink-0"></div>
                      <div>
                        <p className="font-semibold text-teal-800 text-sm">AI Agents Working</p>
                        <p className="text-teal-600 text-xs mt-0.5">{generationProgress.label || 'Initializing...'}</p>
                      </div>
                      <span className="ml-auto text-teal-700 font-bold text-lg">{generationProgress.pct}%</span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-teal-100 rounded-full h-2 mb-4">
                      <div
                        className="bg-teal-500 h-2 rounded-full transition-all duration-700 ease-out"
                        style={{ width: `${generationProgress.pct}%` }}
                      ></div>
                    </div>

                    {/* Stage steps */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { stages: ['case_classifier', 'legal_framework_builder', 'negligence_checker'], label: 'Case Analysis', icon: '⚖️' },
                        { stages: ['biography_analyst', 'liability_analyst'], label: 'Writing Sections', icon: '✍️' },
                        { stages: ['medical_analyst', 'damages_analyst'], label: 'Medical & Damages', icon: '🏥' },
                        { stages: ['quality_reviewer', 'adversarial_reviewer', 'intro_analyst', 'demand_analyst', 'writer', 'docx_generator'], label: 'Review & Finalize', icon: '✅' },
                      ].map((group, i) => {
                        const isActive = group.stages.includes(generationProgress.stage);
                        const isDone = generationProgress.pct > (i === 0 ? 24 : i === 1 ? 50 : i === 2 ? 68 : 98);
                        return (
                          <div key={i} className={`flex items-center gap-2 p-2 rounded-lg text-xs transition-all ${isDone ? 'bg-emerald-50 text-emerald-700' :
                              isActive ? 'bg-teal-100 text-teal-700 ring-1 ring-teal-300' :
                                'bg-white/50 text-slate-400'
                            }`}>
                            <span className="text-sm">{group.icon}</span>
                            <span className="font-medium">{group.label}</span>
                            {isDone && <svg className="w-3 h-3 ml-auto" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                            {isActive && <div className="w-2 h-2 ml-auto bg-teal-500 rounded-full animate-pulse"></div>}
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs text-teal-400 mt-3 text-center">
                      Typical generation time: 3–8 minutes depending on document complexity
                    </p>
                  </div>
                )}

                {/* Non-generating status message */}
                {!generatingDraft && draftMessage && (
                  <div className={`mb-4 p-4 rounded-lg flex items-center gap-3 ${draftMessage.startsWith('✅') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      draftMessage.startsWith('❌') ? 'bg-red-50 text-red-700 border border-red-200' :
                        'bg-teal-50 text-teal-700 border border-teal-200'
                    }`}>
                    <span>{draftMessage}</span>
                  </div>
                )}

                {draftMessage && (
                  <div className={`mb-4 p-4 rounded-lg flex items-center gap-3 ${draftMessage.includes('success') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      draftMessage.includes('Failed') || draftMessage.includes('Please') ? 'bg-red-50 text-red-700 border border-red-200' :
                        'bg-teal-50 text-teal-700 border border-teal-200'
                    }`}>
                    {draftMessage.includes('Generating') && (
                      <div className="w-5 h-5 border-2 border-teal-300 border-t-teal-600 rounded-full animate-spin"></div>
                    )}
                    <span>{draftMessage}</span>
                  </div>
                )}

                {drafts.length === 0 ? (
                  <div className="text-center py-16 bg-gradient-to-br from-slate-50 to-teal-50/30 rounded-xl border-2 border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </div>
                    <p className="text-slate-600 text-lg font-medium mb-2">No drafts yet</p>
                    <p className="text-slate-500 text-sm mb-6">Generate a demand draft using AI or upload an existing one</p>
                    <div className="flex justify-center gap-3">
                      <button
                        onClick={() => draftFileInputRef.current?.click()}
                        className="px-5 py-2.5 bg-white text-slate-700 rounded-lg hover:bg-slate-50 font-medium border border-slate-200 transition-colors"
                      >
                        Upload Existing Draft
                      </button>
                      <button
                        onClick={handleGenerateDemandDraft}
                        disabled={generatingDraft}
                        className="px-5 py-2.5 bg-gradient-to-r from-slate-700 to-teal-600 text-white rounded-lg hover:from-slate-600 hover:to-teal-500 font-medium transition-all shadow-sm disabled:opacity-50"
                      >
                        Generate with AI
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {drafts.map(draft => (
                      <div key={draft.id} className="p-4 bg-white rounded-lg border border-slate-200 hover:shadow-sm hover:border-slate-300 transition-all">
                        <div className="flex justify-between items-start">
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-teal-50 rounded-lg flex items-center justify-center flex-shrink-0">
                              <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                            <div>
                              <p className="font-medium text-slate-800">{draft.draftName || draft.title || 'Demand Draft'}</p>
                              <p className="text-sm text-slate-500">
                                Version v{draft.currentVersionNumber ||
                                  (draft.version ? (draft.version.startsWith('v') ? draft.version.slice(1) : draft.version) : '1')}
                                {draft.totalVersions > 0 && ` • ${draft.totalVersions} revision${draft.totalVersions !== 1 ? 's' : ''}`}
                                {' '}• Created {formatDate(draft.createdAt)}
                              </p>
                              {draft.filePath && (
                                <p className="text-xs text-slate-400 mt-1">Uploaded file</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${draft.status === 'FINALIZED' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                                draft.status === 'SENT' ? 'bg-sky-100 text-sky-700 border border-sky-200' :
                                  'bg-amber-100 text-amber-700 border border-amber-200'
                              }`}>
                              {draft.status === 'IN_REVIEW' ? 'In Review' : draft.status}
                            </span>
                            <button
                              onClick={() => setSelectedDraft(draft)}
                              className="p-2 text-slate-500 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                              title="Edit draft"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handleDeleteDraft(draft.id)}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete draft"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                        {draft.content && (
                          <div
                            className="mt-4 pt-4 border-t border-slate-100 cursor-pointer hover:bg-slate-50 -mx-4 px-4 -mb-4 pb-4 rounded-b-lg transition-colors"
                            onClick={() => setSelectedDraft(draft)}
                          >
                            <p className="text-sm text-slate-600 line-clamp-3 whitespace-pre-line">
                              {(() => {
                                const text = draft.content
                                  .replace(/<br\s*\/?>/gi, '\n')
                                  .replace(/<\/p>/gi, '\n')
                                  .replace(/<[^>]+>/g, '')
                                  .replace(/&nbsp;/g, ' ')
                                  .replace(/&amp;/g, '&')
                                  .replace(/&lt;/g, '<')
                                  .replace(/&gt;/g, '>')
                                  .replace(/&quot;/g, '"')
                                  .replace(/[ \t]+/g, ' ')
                                  .replace(/\n\s+/g, '\n')
                                  .trim();
                                const preview = text.substring(0, 300);
                                return preview.length < text.length ? preview + '...' : preview;
                              })()}
                            </p>
                            <p className="text-xs text-teal-600 mt-2 font-medium">Click to open in editor</p>
                          </div>
                        )}
                        {!draft.content && (
                          <div
                            className="mt-4 pt-4 border-t border-slate-100 cursor-pointer hover:bg-slate-50 -mx-4 px-4 -mb-4 pb-4 rounded-b-lg transition-colors"
                            onClick={() => setSelectedDraft(draft)}
                          >
                            <p className="text-sm text-slate-500 italic">Click to open and edit this draft</p>
                          </div>
                        )}
                        {draft.filePath && !draft.content ? (
                          <div
                            className="mt-4 pt-4 border-t border-slate-100 cursor-pointer hover:bg-slate-50 -mx-4 px-4 -mb-4 pb-4 rounded-b-lg transition-colors"
                            onClick={() => handleOpenDraft(draft)}
                          >
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                              <svg className="w-4 h-4 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                              </svg>
                              <span className="italic">AI-generated draft — stored in S3. Click to load and edit.</span>
                            </div>
                            <p className="text-xs text-teal-600 mt-2 font-medium">Click to open in editor ↗</p>
                          </div>
                        ) : draft.content ? (
                          <div
                            className="mt-4 pt-4 border-t border-slate-100 cursor-pointer hover:bg-slate-50 ..."
                            onClick={() => handleOpenDraft(draft)}
                          >
                            {/* existing content preview */}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'communication' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-slate-800">Communication History</h2>
                  <button
                    onClick={() => setShowDocRequestModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-500 transition-colors font-medium text-sm"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Request Documents
                  </button>
                </div>

                <div className="mb-6">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type a message to send to the client..."
                      className="flex-1 px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all"
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                    />
                    <button
                      onClick={sendMessage}
                      className="px-5 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors font-medium"
                    >
                      Send
                    </button>
                  </div>
                </div>

                {communications.length === 0 ? (
                  <div className="text-center py-16 bg-gradient-to-br from-slate-50 to-teal-50/30 rounded-xl border-2 border-dashed border-slate-200">
                    <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                    </div>
                    <p className="text-slate-600 text-lg font-medium mb-2">No communications yet</p>
                    <p className="text-slate-500 text-sm">Communications will appear here when you send intake forms or the client submits information</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {communications.map(comm => (
                      <div key={comm.id} className={`p-4 rounded-lg ${isOutgoing(comm.type)
                          ? 'bg-slate-50 border border-slate-200 ml-8'
                          : 'bg-emerald-50/50 border border-emerald-100 mr-8'
                        }`}>
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${isOutgoing(comm.type) ? 'bg-slate-200' : 'bg-emerald-100'
                            }`}>
                            <svg className={`w-5 h-5 ${isOutgoing(comm.type) ? 'text-slate-600' : 'text-emerald-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={getCommunicationIcon(comm.type)} />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${isOutgoing(comm.type)
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-emerald-100 text-emerald-700'
                                }`}>
                                {getCommunicationLabel(comm.type)}
                              </span>
                              <span className={`px-2 py-0.5 rounded text-xs ${comm.direction === 'OUTGOING'
                                  ? 'bg-blue-100 text-blue-600'
                                  : 'bg-green-100 text-green-600'
                                }`}>
                                {comm.direction === 'OUTGOING' ? 'Sent' : 'Received'}
                              </span>
                            </div>
                            <p className="font-medium text-slate-800 mt-1">{comm.subject}</p>
                            {comm.content && (
                              <p className="text-slate-600 text-sm mt-1">{comm.content}</p>
                            )}
                            <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                              <span>{formatDateTime(comm.createdAt)}</span>
                              {comm.senderName && (
                                <span className="flex items-center gap-1">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  {comm.senderName}
                                </span>
                              )}
                              {comm.recipientName && (
                                <span className="flex items-center gap-1">
                                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                  </svg>
                                  To: {comm.recipientName}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedDraft && (
        <DocumentEditor
          caseId={id}
          draft={selectedDraft}
          onClose={() => setSelectedDraft(null)}
          onSaved={(newDraft) => {
            setDrafts(prev => [...prev, newDraft]);
            setSelectedDraft(null);
          }}
          onDraftUpdated={(updatedDraft) => {
            setDrafts(prev => prev.map(d => d.id === updatedDraft.id ? updatedDraft : d));
          }}
        />
      )}

      {previewDoc && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-purple-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 truncate max-w-md">{previewDoc.originalFileName}</h3>
                  <p className="text-sm text-slate-500">{formatFileSize(previewDoc.fileSize)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Download button in modal – now also uses authenticated fetch */}
                <button
                  onClick={() => handleDownload(previewDoc.id, previewDoc.originalFileName)}
                  className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors flex items-center gap-2 font-medium"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download
                </button>
                <button
                  onClick={closePreview}
                  className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* // Replace the entire preview content section with this: */}

            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              {previewLoading && (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600">Loading preview...</p>
                  </div>
                </div>
              )}

              {!previewLoading && (
                <>
                  {/* PDF Preview */}
                  {previewDoc.previewUrl && isPdfDocument(previewDoc.contentType) && (
                    <iframe
                      src={previewDoc.previewUrl}
                      className="w-full h-full min-h-[70vh] rounded-lg border-0"
                      title={previewDoc.originalFileName}
                    />
                  )}

                  {/* Image Preview */}
                  {previewDoc.previewUrl && isImageDocument(previewDoc.contentType) && (
                    <div className="flex items-center justify-center h-full">
                      <img
                        src={previewDoc.previewUrl}
                        alt={previewDoc.originalFileName}
                        className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg"
                      />
                    </div>
                  )}

                  {/* Word Document Preview - Rendered as HTML */}
                  {previewDoc.isWordDoc && previewDoc.htmlContent && (
                    <div className="bg-white rounded-lg shadow-lg p-8 max-w-4xl mx-auto">
                      <div
                        className="prose prose-slate max-w-none"
                        dangerouslySetInnerHTML={{ __html: previewDoc.htmlContent }}
                        style={{
                          fontFamily: 'Georgia, serif',
                          lineHeight: '1.6',
                          fontSize: '14px'
                        }}
                      />
                    </div>
                  )}

                  {/* Fallback for unsupported types */}
                  {!previewDoc.previewUrl && !previewDoc.htmlContent && (
                    <div className="flex items-center justify-center h-full text-center p-8 bg-white rounded-lg">
                      <div>
                        <svg className="w-16 h-16 text-slate-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-slate-600 font-medium">Preview not available</p>
                        <p className="text-sm text-slate-400 mt-2">Use the Download button to view this file</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showDocRequestModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800">Request Documents from Client</h3>
                <button
                  onClick={() => setShowDocRequestModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-slate-600 mb-2">
                  A secure link will be sent to <span className="font-medium">{caseData?.clientEmail || 'the client'}</span>
                  {caseData?.clientName && <span> ({caseData.clientName})</span>} to upload documents.
                </p>
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Message to client (optional)
                </label>
                <textarea
                  value={docRequestMessage}
                  onChange={(e) => setDocRequestMessage(e.target.value)}
                  placeholder="Please provide any additional medical records or bills related to your case..."
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-400 focus:border-transparent transition-all resize-none"
                  rows={4}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowDocRequestModal(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={sendDocumentRequest}
                  disabled={sendingDocRequest || !caseData?.clientEmail}
                  className="px-5 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-500 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {sendingDocRequest ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      Send Request
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* // Add the modal before the closing </div> tag at the end of the component: */}
      {duplicateFile && (
        <DuplicateFileModal
          fileName={duplicateFile}
          onOverride={handleOverrideFile}
          onRename={handleRenameFile}
          onCancel={handleCancelDuplicate}
        />
      )}
      {/* // Add the modal before the closing </div> tag at the end of the component (after DuplicateFileModal): */}
      {clientUploadedFile && (
        <ClientUploadedModal
          fileName={clientUploadedFile}
          onRename={handleRenameClientFile}
          onCancel={handleCancelClientFile}
        />
      )}

      {/* #3 — ConfirmModal replaces window.confirm */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        danger={confirmModal.danger !== false}
        confirmLabel={confirmModal.confirmLabel || 'Confirm'}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(m => ({ ...m, isOpen: false }))}
      />

      {/* #2 — Tab switch unsaved guard */}
      {showTabGuard && (
        <ConfirmModal
          isOpen={true}
          title="You have unsaved changes"
          message="You have unsaved edits in one or more sections. Switching tabs will discard them. Save your changes first, or continue to discard."
          danger={true}
          confirmLabel="Discard & switch"
          onConfirm={() => {
            setShowTabGuard(false);
            setActiveTab(pendingTab);
            setPendingTab(null);
          }}
          onCancel={() => { setShowTabGuard(false); setPendingTab(null); }}
        />
      )}

      {/* #13 — Upload tag selector modal */}
      {showUploadTagModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-1">Tag these documents</h3>
            <p className="text-sm text-slate-500 mb-4">
              Tagging helps AI extraction and exhibit labelling. You can change tags later.
            </p>
            <select
              value={uploadTag}
              onChange={e => setUploadTag(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-400 focus:border-transparent mb-5"
            >
              <option value="">— No tag —</option>
              {documentTags.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <div className="flex gap-3 justify-end">
              <button onClick={() => { setShowUploadTagModal(false); setPendingFiles([]); }} className="px-4 py-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium">Cancel</button>
              <button onClick={handleUploadWithTag} className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-medium hover:bg-teal-700">Upload</button>
            </div>
          </div>
        </div>
      )}
    </SidebarLayout>
  );
}
