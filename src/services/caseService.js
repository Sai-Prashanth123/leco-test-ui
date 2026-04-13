import {
  MOCK_CASES,
  MOCK_DOCUMENTS_BY_CASE,
  MOCK_DRAFTS_BY_CASE,
  MOCK_NOTIFICATIONS,
  MOCK_COMMUNICATIONS_BY_CASE,
  createMockCase,
} from '../mocks/mockData.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const API_URL = import.meta.env.VITE_API_URL || '';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

const handleResponse = async (response) => {
  if (response.status === 401 || response.status === 403) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new Error('Session expired. Please log in again.');
  }
  
  if (!response.ok) {
    const errorText = await response.text();
    try {
      const errorJson = JSON.parse(errorText);
      throw new Error(errorJson.message || `Request failed with status ${response.status}`);
    } catch (e) {
      if (e.message.includes('Session expired')) throw e;
      throw new Error(errorText || `Request failed with status ${response.status}`);
    }
  }
  
  return response.json();
};

export const caseService = {
  async createRequisition(data) {
    if (USE_MOCK) {
      const newCase = createMockCase(data);
      return { data: newCase };
    }
    const response = await fetch(`${API_URL}/api/cases`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  async getCases(status = null, userId) {
    if (USE_MOCK) {
      return status ? MOCK_CASES.filter(c => c.status === status) : [...MOCK_CASES];
    }
    const url = status ? `${API_URL}/api/cases?status=${status}` : `${API_URL}/api/cases/my-cases`;
    const response = await fetch(url, {
      headers: getAuthHeaders(),
      'X-User-Id': userId,
    });
    return handleResponse(response);
  },

  async getRequisitionPreview(clientName) {
    if (USE_MOCK) {
      const seq = String(MOCK_CASES.length + 1).padStart(6, '0');
      const slug = clientName ? clientName.replace(/\s+/g, '') : 'ClientName';
      return { data: `${seq}-${slug}` };
    }
    const response = await fetch(
      `${API_URL}/api/cases/requisition-preview?clientName=${encodeURIComponent(clientName)}`,
      {
        headers: getAuthHeaders(),
      }
    );
    return handleResponse(response);
  },

  async getCaseById(id) {
    if (USE_MOCK) {
      return MOCK_CASES.find(c => c.id === id) || MOCK_CASES[0];
    }
    const response = await fetch(`${API_URL}/api/cases/${id}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async updateCase(id, data) {
    if (USE_MOCK) {
      const idx = MOCK_CASES.findIndex(c => c.id === id);
      if (idx !== -1) Object.assign(MOCK_CASES[idx], data);
      return { data: MOCK_CASES[idx] || data };
    }
    const response = await fetch(`${API_URL}/api/cases/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },

  async getCaseDocuments(id) {
    if (USE_MOCK) {
      return MOCK_DOCUMENTS_BY_CASE[id] || [];
    }
    const response = await fetch(`${API_URL}/api/cases/${id}/documents`, {
      headers: getAuthHeaders(),
    });
    const result = await response.json();
    return result.data || result;
  },

  async deleteDocument(caseId, documentId) {
    if (USE_MOCK) {
      if (MOCK_DOCUMENTS_BY_CASE[caseId]) {
        const idx = MOCK_DOCUMENTS_BY_CASE[caseId].findIndex(d => d.id === documentId);
        if (idx !== -1) MOCK_DOCUMENTS_BY_CASE[caseId].splice(idx, 1);
      }
      return true;
    }
    const response = await fetch(`${API_URL}/api/cases/${caseId}/documents/${documentId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return response.ok;
  },

  // NEW: Check for duplicate documents
  async checkDuplicateDocument(caseId, fileName) {
    const response = await fetch(
      `${API_URL}/api/cases/${caseId}/documents/check-duplicate?fileName=${encodeURIComponent(fileName)}`,
      {
        headers: getAuthHeaders(),
      }
    );
    return handleResponse(response);
  },

  // UPDATED: Upload document with duplicate handling including CLIENT_UPLOADED
  async uploadDocument(id, file, tag, overrideExisting = false, newFileName = null) {
    const formData = new FormData();
    formData.append('file', file);
    if (tag) formData.append('tag', tag);
    if (overrideExisting) formData.append('overrideExisting', 'true');
    if (newFileName) formData.append('newFileName', newFileName);

    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/api/cases/${id}/documents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    
    // Handle duplicate response (409 Conflict)
    if (response.status === 409) {
      const result = await response.json();
      return result; // Will have isDuplicate: true OR isClientUploaded: true
    }
    
    return response.json();
  },

  async updateDocumentTag(caseId, documentId, tag, exhibitLabel) {
    const response = await fetch(`${API_URL}/api/cases/${caseId}/documents/${documentId}/tag`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ tag, exhibitLabel }),
    });
    return handleResponse(response);
  },

  async getDemandDrafts(id) {
    if (USE_MOCK) {
      return MOCK_DRAFTS_BY_CASE[id] || [];
    }
    const response = await fetch(`${API_URL}/api/cases/${id}/drafts`, {
      headers: getAuthHeaders(),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async createDemandDraft(id, draftName, content, demandAmount) {
    if (USE_MOCK) {
      const newDraft = {
        id: `draft-new-${Date.now()}`,
        draftName: draftName || 'New Draft',
        status: 'DRAFT',
        content: content || '',
        demandAmount: demandAmount || 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        filePath: null,
      };
      if (!MOCK_DRAFTS_BY_CASE[id]) MOCK_DRAFTS_BY_CASE[id] = [];
      MOCK_DRAFTS_BY_CASE[id].push(newDraft);
      return { data: newDraft };
    }
    const response = await fetch(`${API_URL}/api/cases/${id}/drafts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ draftName, content, demandAmount }),
    });
    return handleResponse(response);
  },

  async uploadDemandDraft(id, file, draftName) {
    const formData = new FormData();
    formData.append('file', file);
    if (draftName) formData.append('draftName', draftName);

    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/api/cases/${id}/drafts/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    return handleResponse(response);
  },

  async updateDemandDraft(caseId, draftId, status, content) {
    if (USE_MOCK) {
      const drafts = MOCK_DRAFTS_BY_CASE[caseId] || [];
      const draft = drafts.find(d => d.id === draftId);
      if (draft) { draft.status = status || draft.status; if (content !== undefined) draft.content = content; }
      return { data: draft || {} };
    }
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, content }),
    });
    return handleResponse(response);
  },

  async deleteDemandDraft(caseId, draftId) {
    if (USE_MOCK) {
      if (MOCK_DRAFTS_BY_CASE[caseId]) {
        const idx = MOCK_DRAFTS_BY_CASE[caseId].findIndex(d => d.id === draftId);
        if (idx !== -1) MOCK_DRAFTS_BY_CASE[caseId].splice(idx, 1);
      }
      return true;
    }
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    return response.ok;
  },

  async getDraft(caseId, draftId) {
    if (USE_MOCK) {
      const drafts = MOCK_DRAFTS_BY_CASE[caseId] || [];
      return drafts.find(d => d.id === draftId) || drafts[0] || {};
    }
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async saveDraft(caseId, draftId, content, changeDescription) {
    if (USE_MOCK) {
      const drafts = MOCK_DRAFTS_BY_CASE[caseId] || [];
      const draft = drafts.find(d => d.id === draftId);
      if (draft) { draft.content = content; draft.updatedAt = new Date().toISOString(); }
      return draft || { id: draftId, content };
    }
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ content, changeDescription }),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async saveAsDraft(caseId, draftId, draftName, content) {
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}/save-as`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ draftName, content }),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async getDraftVersions(caseId, draftId) {
    if (USE_MOCK) return [];
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}/versions`, {
      headers: getAuthHeaders(),
    });
    const result = await handleResponse(response);
    return result.versions || result.data || [];
  },

  async getVersion(caseId, draftId, versionNumber) {
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}/versions/${versionNumber}`, {
      headers: getAuthHeaders(),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async restoreVersion(caseId, draftId, versionNumber) {
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}/versions/${versionNumber}/restore`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async downloadDraft(caseId, draftId) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}/download`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.blob();
  },

  async downloadVersion(caseId, draftId, versionNumber) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}/versions/${versionNumber}/download`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.blob();
  },

  async getProcessingStatus(caseId) {
    if (USE_MOCK) return { status: 'idle', ready_for_generation: true };
    const response = await fetch(`${API_URL}/api/cases/${caseId}/processing-status`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) return { status: 'idle', ready_for_generation: false };
    const result = await response.json();
    return result.data || result;
  },

  async generateDemandDraft(id) {
    if (USE_MOCK) return { success: true, jobId: `mock-job-${Date.now()}` };
    const response = await fetch(`${API_URL}/api/cases/${id}/generate-demand-draft`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return response.json();
  },

  async getGenerationStatus(jobId) {
    if (USE_MOCK) return { status: 'completed' };
    const response = await fetch(`${API_URL}/api/cases/generation-status/${jobId}`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) return { status: 'unknown' };
    const result = await response.json();
    return result.data || result;
  },

  async previewDemandDraft(id) {
    const response = await fetch(`${API_URL}/api/cases/${id}/drafts/preview`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return response.json();
  },

  async getCommunications(id) {
    if (USE_MOCK) return MOCK_COMMUNICATIONS_BY_CASE[id] || [];
    const response = await fetch(`${API_URL}/api/cases/${id}/communications`, {
      headers: getAuthHeaders(),
    });
    if (!response.ok) {
      return [];
    }
    const result = await response.json();
    return result.data || result;
  },

  async sendMessage(id, caseRequisitionId, content, direction, type, recipientName, recipientEmail) {
    if (USE_MOCK) {
      const msg = { id: `comm-new-${Date.now()}`, type: type || 'EMAIL_SENT', direction: direction || 'OUTBOUND', content, recipientName, recipientEmail, createdAt: new Date().toISOString() };
      if (!MOCK_COMMUNICATIONS_BY_CASE[id]) MOCK_COMMUNICATIONS_BY_CASE[id] = [];
      MOCK_COMMUNICATIONS_BY_CASE[id].push(msg);
      return { data: msg };
    }
    const response = await fetch(`${API_URL}/api/cases/${id}/communications`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ caseRequisitionId, content, direction, type, recipientName, recipientEmail }),
    });
    return response.json();
  },

  async getNotifications(unreadOnly = false) {
    if (USE_MOCK) {
      return unreadOnly ? MOCK_NOTIFICATIONS.filter(n => !n.read) : [...MOCK_NOTIFICATIONS];
    }
    const url = `${API_URL}/api/notifications${unreadOnly ? '/unread' : ''}`;
    const response = await fetch(url, {
      headers: getAuthHeaders(),
    });
    const result = await response.json();
    return result.data || result;
  },

  async getNotificationCount() {
    if (USE_MOCK) return { count: MOCK_NOTIFICATIONS.filter(n => !n.read).length };
    const response = await fetch(`${API_URL}/api/notifications/unread-count`, {
      headers: getAuthHeaders(),
    });
    return response.json();
  },

  async markNotificationRead(id) {
    if (USE_MOCK) {
      const n = MOCK_NOTIFICATIONS.find(n => n.id === id);
      if (n) n.read = true;
      return true;
    }
    const response = await fetch(`${API_URL}/api/notifications/${id}/read`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });
    return response.ok;
  },

  async markAllNotificationsRead() {
    if (USE_MOCK) {
      MOCK_NOTIFICATIONS.forEach(n => { n.read = true; });
      return true;
    }
    const response = await fetch(`${API_URL}/api/notifications/read-all`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });
    return response.ok;
  },

  async sendIntakeLink(caseId) {
    if (USE_MOCK) return { success: true, message: 'Intake link sent (mock)' };
    const response = await fetch(`${API_URL}/api/intake/cases/${caseId}/send-link`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    return handleResponse(response);
  },

  async compareDraftVersions(caseId, draftId, version1, version2) {
    const response = await fetch(
      `${API_URL}/api/cases/${caseId}/drafts/${draftId}/versions/compare?version1=${version1}&version2=${version2}`,
      { headers: getAuthHeaders() }
    );
    const result = await handleResponse(response);
    return result.data || result;
  },

  async downloadDraftAsDocx(caseId, draftId) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/api/cases/${caseId}/drafts/${draftId}/download/docx`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response.blob();
  },

  async askAIAssistant(selectedText, instruction) {
    if (USE_MOCK) {
      return { result: `[Mock AI] Applied "${instruction}" to: "${selectedText.substring(0, 60)}..."` };
    }
    const response = await fetch(`${API_URL}/api/ai/text-assistant`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ selectedText, instruction }),
    });
    const result = await handleResponse(response);
    return result.data || result;
  },

  async convertDocumentToHtml(formData) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_URL}/api/ai/convert-document`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    return handleResponse(response);
  },
};

export const intakeService = {
  async validateToken(token) {
    const response = await fetch(`${API_URL}/api/intake/form/${token}`);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { valid: false, message: errorData.message || 'Failed to validate intake link' };
    }
    const result = await response.json();
    return { valid: true, ...(result.data || result) };
  },

  async submitIntakeForm(token, formData) {
    const submitData = {
      fullName: formData.fullName,
      dateOfBirth: formData.dateOfBirth,
      phone: formData.phoneNumber,
      email: formData.emailAddress,
      address: formData.address || '',
      incidentDescription: formData.incidentDescription || '',
      incidentDate: formData.incidentDate,
      incidentLocation: formData.incidentLocation || '',
      injuryDescription: formData.injuryDescription || '',
      medicalTreatment: formData.medicalTreatment || '',
      currentSymptoms: formData.currentSymptoms || '',
      additionalNotes: formData.clientNarrative || '',
      fileNames: formData.fileNames || '',
      filesCount: formData.filesCount || 0,
    };
 
    const response = await fetch(`${API_URL}/api/intake/submit/${token}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(submitData),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { 
        valid: false, 
        message: errorData.message || errorData.error || 'Failed to submit intake form. Please check all fields and try again.' 
      };
    }
    
    const result = await response.json();
    return { valid: true, ...result };
  },

  // UPDATED: Upload intake document with duplicate handling
  async uploadIntakeDocument(token, file, overrideExisting = false, newFileName = null) {
    const formData = new FormData();
    formData.append('file', file);
    if (overrideExisting) formData.append('overrideExisting', 'true');
    if (newFileName) formData.append('newFileName', newFileName);

    const response = await fetch(`${API_URL}/api/intake/upload/${token}`, {
      method: 'POST',
      body: formData,
    });
    
    // Handle duplicate response (409 Conflict)
    if (response.status === 409) {
      const result = await response.json();
      return { success: false, isDuplicate: true, fileName: result.fileName };
    }
    
    return { success: response.ok };
  },
};

export const documentRequestService = {
  async createDocumentRequest(caseId, caseRequisitionId, clientName, clientEmail, requestMessage) {
    const response = await fetch(`${API_URL}/api/intake/document-requests`, {
      method: 'POST',
      headers: getAuthHeaders(),  
      body: JSON.stringify({
        caseId,
        caseRequisitionId,
        clientName,
        clientEmail,
        requestMessage
      }),
    });
    return handleResponse(response);
  },
  
  async validateToken(token) {
    const response = await fetch(`${API_URL}/api/intake/document-requests/form/${token}`);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { valid: false, message: errorData.message || 'Failed to validate document request link' };
    }
    const result = await response.json();
    return { valid: true, ...(result.data || result) };
  },
  
  async getDocumentRequestsByCaseId(caseId) {
    const response = await fetch(`${API_URL}/api/intake/document-requests/case/${caseId}`, {
      headers: getAuthHeaders(),
    });
    return handleResponse(response);
  },
  
  // UPDATED: Upload document with duplicate handling
  async uploadDocument(token, file, tag, overrideExisting = false, newFileName = null) {
    const formData = new FormData();
    formData.append('file', file);
    if (tag) formData.append('tag', tag);
    if (overrideExisting) formData.append('overrideExisting', 'true');
    if (newFileName) formData.append('newFileName', newFileName);

    const response = await fetch(`${API_URL}/api/intake/document-requests/upload/${token}`, {
      method: 'POST',
      body: formData,
    });
    
    // Handle duplicate response (409 Conflict)
    if (response.status === 409) {
      const errorData = await response.json().catch(() => ({}));
      return { 
        valid: false, 
        isDuplicate: true,
        fileName: errorData.fileName,
        message: errorData.message || 'File with this name already exists' 
      };
    }
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { valid: false, message: errorData.message || 'Failed to upload document' };
    }
    
    return { valid: true };
  },
  
  async submitDocuments(token, data) {
    const response = await fetch(`${API_URL}/api/intake/document-requests/submit/${token}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return { 
        valid: false, 
        message: errorData.message || errorData.error || 'Failed to submit documents. Please try again.' 
      };
    }
    
    const result = await response.json();
    return { valid: true, ...result };
  },
};