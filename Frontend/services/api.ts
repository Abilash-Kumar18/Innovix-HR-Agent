import axios from 'axios';

// IMPORTANT: Set VITE_API_URL in .env.local for local testing (e.g., http://localhost:8000)
export const API_URL = (import.meta as any).env?.VITE_API_URL || "https://innovix-hr-agent.onrender.com";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- AI AGENT ---
export const sendMessageToBackend = async (userMessage: string, employeeId: string) => {
  try {
    const response = await api.post('/chat', {
      message: userMessage,
      employee_id: employeeId
    });
    return response.data.response;
  } catch (error) {
    console.error("❌ Connection Error:", error);
    return "Error: Could not connect to the HR Brain. Make sure the backend terminal is running!";
  }
};

// --- DATABASE CALLS ---
export const fetchUserProfile = async (id: string) => {
  const res = await api.get(`/api/users/${id}`);
  return res.data;
};

export const updateUserProfile = async (
  id: string,
  data: {
    name?: string;
    email?: string;
    department?: string;
    phone_number?: string;
    home_address?: string;
    emergency_contact?: string;
    location?: string;
    bio?: string;
  }
) => {
  const res = await api.post(`/api/users/${id}`, data);
  return res.data;
};

export const uploadUserAvatar = async (id: string, file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post(`/api/users/${id}/avatar`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const deleteUserAvatar = async (id: string) => {
  const res = await api.post(`/api/users/${id}/avatar/delete`);
  return res.data;
};

export const getUserAvatarUrl = (id: string, cacheBuster?: number) =>
  `${API_URL}/api/users/${id}/avatar${cacheBuster ? `?t=${cacheBuster}` : ''}`;

export const clearUserProfileDetails = async (id: string) => {
  const res = await api.post(`/api/users/${id}/details/clear`);
  return res.data;
};

export const changeUserPassword = async (id: string, current_password: string, new_password: string) => {
  const res = await api.post(`/api/users/${id}/password`, { current_password, new_password });
  return res.data;
};

export const sendPasswordResetOtp = async (id: string) => {
  const res = await api.post(`/api/users/${id}/password/send-otp`);
  return res.data;
};

export const verifyPasswordResetOtp = async (id: string, otp: string, new_password: string) => {
  const res = await api.post(`/api/users/${id}/password/verify-otp`, { otp, new_password });
  return res.data;
};

export const updateUserPreferences = async (
  id: string,
  preferences: {
    email_notifications: boolean;
    leave_alerts: boolean;
    policy_alerts: boolean;
    timezone: string;
    language: string;
    compact_sidebar: boolean;
  }
) => {
  const res = await api.post(`/api/users/${id}/preferences`, preferences);
  return res.data;
};

export const fetchAllEmployees = async () => {
  const res = await api.get('/api/employees');
  return res.data;
};

export const createEmployee = async (data: {
  name: string;
  email: string;
  password?: string;
  department: string;
  role?: string;
  casual_leaves_left?: number;
  sick_leaves_left?: number;
  onboarding_status?: string;
}) => {
  const res = await api.post('/api/employees', data);
  return res.data;
};

export const updateEmployee = async (
  id: string,
  data: {
    name?: string;
    email?: string;
    department?: string;
    role?: string;
    casual_leaves_left?: number;
    sick_leaves_left?: number;
    onboarding_status?: string;
  }
) => {
  const res = await api.put(`/api/employees/${id}`, data);
  return res.data;
};

export const deleteEmployee = async (id: string) => {
  const res = await api.delete(`/api/employees/${id}`);
  return res.data;
};

export const fetchTickets = async () => {
  const res = await api.get('/api/tickets');
  return res.data;
};

export const createTicket = async (data: any) => {
  const res = await api.post('/api/tickets', data);
  return res.data;
};

export const updateTicketStatus = async (id: string, status: string) => {
  const res = await api.put(`/api/tickets/${id}`, { status });
  return res.data;
};

// --- FILE UPLOAD ---
export const uploadDocumentToBackend = async (employeeId: string, documentType: string, file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  try {
    // FastAPI expects employee_id and document_type as query parameters here
    const response = await api.post(
      `/api/chat/upload_document?employee_id=${employeeId}&document_type=${encodeURIComponent(documentType)}`, 
      formData, 
      {
        headers: { 'Content-Type': 'multipart/form-data' }
      }
    );
    return response.data;
  } catch (error) {
    console.error("❌ Upload Error:", error);
    throw new Error("Failed to upload document.");
  }
};

// --- GOOGLE CALENDAR ---
export const fetchCalendarEvents = async (month?: number, year?: number) => {
  const params: Record<string, number> = {};
  if (month) params.month = month;
  if (year) params.year = year;
  const res = await api.get('/api/calendar/events', { params });
  return res.data;
};

// --- HR APPROVALS & LEAVES ---
export const fetchPendingApprovals = async () => {
  const res = await api.get('/api/approvals');
  return res.data;
};

export const handleApprovalAction = async (trxId: string, status: 'APPROVED' | 'REJECTED') => {
  const res = await api.put(`/api/approvals/${trxId}`, { status });
  return res.data;
};

export const fetchLeaveRequests = async () => {
  const res = await api.get('/api/leaves');
  return res.data;
};

export const handleLeaveAction = async (reqId: string, status: 'APPROVED' | 'REJECTED') => {
  const res = await api.put(`/api/leaves/${reqId}`, { status });
  return res.data;
};

// --- POLICY MANAGEMENT ---
export const fetchActivePolicies = async () => {
  const res = await api.get('/api/policies/active');
  return res.data;
};

export const fetchPolicyDrafts = async () => {
  const res = await api.get('/api/policies/drafts');
  return res.data;
};

export const uploadPolicyDocument = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/api/policies/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const deletePolicyDocument = async (policyId: string) => {
  const res = await api.delete(`/api/policies/${policyId}`);
  return res.data;
};

export const getPolicyDownloadUrl = (policyId: string) => `${API_URL}/api/policies/download/${policyId}`;