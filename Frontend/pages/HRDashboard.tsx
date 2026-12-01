import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ProfileSection, SettingsSection } from '../components/ProfileAndSettings';
import {
  User,
  Calendar as CalendarIcon,
  BellRing,
  CheckCircle,
  Search,
  Plus,
  FileText,
  Upload,
  X,
  MessageSquare,
  Bot,
  Send,
  Menu,
  Download,
  Trash2,
  ShieldAlert,
  Mail,
  Briefcase,
  Loader2,
  Eye,
  Pencil,
  ShieldCheck,
  Building2,
} from 'lucide-react';

import {
  sendMessageToBackend,
  fetchTickets,
  updateTicketStatus,
  fetchAllEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  fetchUserProfile,
  getUserAvatarUrl,
  fetchPendingApprovals,
  handleApprovalAction,
  fetchLeaveRequests,
  handleLeaveAction,
  fetchActivePolicies,
  fetchPolicyDrafts,
  uploadPolicyDocument,
  deletePolicyDocument,
  getPolicyDownloadUrl,
} from '../services/api';

// --- 1. FULL PAGE AI CHAT COMPONENT (CONNECTED) ---
const AIChatPage = ({ userId, initialPrompt }: { userId: string; initialPrompt?: string }) => {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'ai', text: 'Hello! I am CoHR, your HR Admin Copilot. How can I help you today?' },
  ]);
  const [inputText, setInputText] = useState(initialPrompt || '');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialPrompt) setInputText(initialPrompt);
  }, [initialPrompt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (customText?: string) => {
    const textToSend = (customText ?? inputText).trim();
    if (!textToSend || loading) return;

    setMessages((prev) => [...prev, { id: Date.now(), sender: 'user', text: textToSend }]);
    if (!customText) setInputText('');
    setLoading(true);

    try {
      const aiResponse = await sendMessageToBackend(textToSend, userId);
      setMessages((prev) => [...prev, { id: Date.now() + 1, sender: 'ai', text: aiResponse }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'ai', text: 'Error: Could not connect to the HR Brain.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'List all employees',
    'Check upcoming company holidays this month',
    'Invite a new hire',
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-9.5rem)] md:h-[calc(100vh-8.5rem)] bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-lime-400 to-green-500 flex items-center justify-center text-white shadow-md shadow-lime-200 shrink-0">
            <Bot size={22} />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-800">CoHR Copilot</h2>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-xs sm:text-sm text-slate-500">
                {loading ? 'Thinking...' : 'Online • HR Admin Clearance'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="text-xs font-medium bg-slate-50 hover:bg-lime-50 hover:text-lime-700 text-slate-600 border border-slate-200 px-3 py-1.5 rounded-full transition-colors disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6 bg-slate-50/50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-3 max-w-[90%] sm:max-w-[80%] ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.sender === 'user' ? 'hidden' : 'bg-lime-100 text-lime-600'}`}>
                {msg.sender === 'ai' && <Bot size={16} />}
              </div>
              <div
                className={`p-3.5 sm:p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-slate-900 text-white rounded-tr-sm'
                    : 'bg-white text-slate-700 border border-slate-100 rounded-tl-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="text-sm text-slate-400 italic flex items-center gap-2">
            <Loader2 size={16} className="animate-spin text-lime-600" /> Agent is thinking...
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="p-4 sm:p-6 bg-white border-t border-slate-100">
        <div className="flex gap-3 items-center bg-slate-50 p-2 rounded-full border border-slate-200 focus-within:border-lime-500 transition-all">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type an HR command..."
            className="flex-1 bg-transparent px-3 sm:px-4 py-2 text-sm sm:text-base text-slate-700 focus:outline-none"
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          />
          <button
            onClick={() => handleSend()}
            disabled={!inputText.trim() || loading}
            className="w-10 h-10 bg-lime-500 hover:bg-lime-600 disabled:bg-slate-300 text-white rounded-full flex items-center justify-center transition-all shadow-md shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

// --- 2. GOOGLE CALENDAR PAGE ---
const CalendarPage = ({ onNavigate, timezone }: { onNavigate: (page: string) => void; timezone?: string }) => {
  const tz = encodeURIComponent(timezone || 'Asia/Kolkata');
  const googleCalendarEmbedUrl =
    `https://calendar.google.com/calendar/embed?height=600&wkst=1&bgcolor=%23ffffff&ctz=${tz}&showTitle=0&showPrint=0&showTabs=1&showCalendars=0&src=ZW4uaW5kaWFuI2hvbGlkYXlAZ3JvdXAudi5jYWxlbmRhci5nb29nbGUuY29t&color=%230B8043`;

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] md:h-[calc(100vh-8.5rem)] min-h-[520px] w-full space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Company Calendar</h2>
          <p className="text-sm text-slate-500">View official company events, meetings, and holidays.</p>
        </div>
        <button
          onClick={() => onNavigate('notifications')}
          className="w-full sm:w-auto justify-center bg-lime-500 hover:bg-lime-600 text-slate-900 px-5 py-2.5 rounded-full font-bold text-sm shadow-md shadow-lime-100 transition-all flex items-center gap-2"
        >
          <BellRing size={16} /> Review Leave Requests
        </button>
      </div>

      <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden relative min-h-[420px]">
        <iframe
          src={googleCalendarEmbedUrl}
          style={{ border: 0, width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
          frameBorder="0"
          scrolling="no"
          title="Company Google Calendar"
        />
      </div>
    </div>
  );
};

// --- 3. DASHBOARD OVERVIEW ---
const DashboardOverview = ({
  onNavigate,
  pendingCount,
  empCount,
  policyCount,
  recentTickets,
}: {
  onNavigate: (page: string, prompt?: string) => void;
  pendingCount: number;
  empCount: number;
  policyCount: number;
  recentTickets: any[];
}) => (
  <div className="space-y-6">
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Dashboard Overview</h2>
        <p className="text-sm text-slate-500">Welcome back, here is what's happening across Innvoix HR today.</p>
      </div>

      <button
        onClick={() => onNavigate('chat')}
        className="w-full sm:w-auto justify-center bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-slate-200 transition-all flex items-center gap-2"
      >
        <MessageSquare size={18} className="text-lime-400" /> Ask AI Copilot
      </button>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      <button
        onClick={() => onNavigate('employees')}
        className="text-left bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md hover:border-lime-200 transition-all relative overflow-hidden group"
      >
        <div className="absolute right-0 top-0 w-24 h-24 bg-lime-100 rounded-bl-full -mr-4 -mt-4 opacity-50 group-hover:scale-110 transition-transform" />
        <h3 className="text-slate-500 text-sm font-medium relative z-10">Total Employees</h3>
        <p className="text-3xl sm:text-4xl font-bold text-slate-800 mt-2 relative z-10">{empCount}</p>
        <span className="text-xs font-bold text-lime-700 bg-lime-50 px-2.5 py-1 rounded-full mt-3 inline-block relative z-10">
          View Directory →
        </span>
      </button>

      <button
        onClick={() => onNavigate('notifications')}
        className="text-left bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md hover:border-orange-200 transition-all"
      >
        <h3 className="text-slate-500 text-sm font-medium">Pending Approvals</h3>
        <p className="text-3xl sm:text-4xl font-bold text-slate-800 mt-2">{pendingCount}</p>
        <div className="w-full bg-slate-100 h-2 rounded-full mt-4 overflow-hidden">
          <div
            className="bg-orange-400 h-full transition-all"
            style={{ width: `${Math.min(100, pendingCount * 20)}%` }}
          />
        </div>
        <p className="text-xs font-semibold text-orange-600 mt-2">
          {pendingCount > 0 ? 'Review Queue →' : 'All caught up'}
        </p>
      </button>

      <button
        onClick={() => onNavigate('calendar')}
        className="text-left bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md hover:border-lime-200 transition-all"
      >
        <h3 className="text-slate-500 text-sm font-medium">Company Calendar</h3>
        <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-2">Google Sync</p>
        <span className="text-xs font-bold text-green-700 bg-green-50 px-2.5 py-1 rounded-full mt-3 inline-block">
          View Holidays & Events →
        </span>
      </button>

      <button
        onClick={() => onNavigate('policies')}
        className="text-left bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md hover:border-blue-200 transition-all"
      >
        <h3 className="text-slate-500 text-sm font-medium">Active Policies</h3>
        <p className="text-3xl sm:text-4xl font-bold text-slate-800 mt-2">{policyCount}</p>
        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full mt-3 inline-block">
          Manage Knowledge Base →
        </span>
      </button>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <h3 className="font-bold text-slate-800 text-lg">Quick HR Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => onNavigate('chat', 'I want to invite a new hire.')}
            className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 hover:bg-lime-50 border border-slate-100 hover:border-lime-200 transition-all text-left"
          >
            <div className="p-2.5 rounded-xl bg-lime-100 text-lime-700"><Plus size={18} /></div>
            <div>
              <div className="font-bold text-sm text-slate-800">Invite New Hire</div>
              <div className="text-xs text-slate-500">Launch AI onboarding</div>
            </div>
          </button>
          <button
            onClick={() => onNavigate('policies')}
            className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 transition-all text-left"
          >
            <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700"><Upload size={18} /></div>
            <div>
              <div className="font-bold text-sm text-slate-800">Upload Policy PDF</div>
              <div className="text-xs text-slate-500">Sync to Pinecone RAG</div>
            </div>
          </button>
          <button
            onClick={() => onNavigate('notifications')}
            className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 hover:bg-orange-50 border border-slate-100 hover:border-orange-200 transition-all text-left"
          >
            <div className="p-2.5 rounded-xl bg-orange-100 text-orange-700"><BellRing size={18} /></div>
            <div>
              <div className="font-bold text-sm text-slate-800">Review Approvals</div>
              <div className="text-xs text-slate-500">{pendingCount} pending items</div>
            </div>
          </button>
          <button
            onClick={() => onNavigate('calendar')}
            className="flex items-center gap-3 p-4 rounded-2xl bg-slate-50 hover:bg-green-50 border border-slate-100 hover:border-green-200 transition-all text-left"
          >
            <div className="p-2.5 rounded-xl bg-green-100 text-green-700"><CalendarIcon size={18} /></div>
            <div>
              <div className="font-bold text-sm text-slate-800">Company Calendar</div>
              <div className="text-xs text-slate-500">Google Calendar live</div>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Pending Tickets Preview */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-lg">Recent Pending Requests</h3>
          <button onClick={() => onNavigate('notifications')} className="text-xs font-bold text-lime-600 hover:underline">
            View All →
          </button>
        </div>
        {recentTickets.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            All caught up! No pending employee requests.
          </div>
        ) : (
          <div className="space-y-3">
            {recentTickets.slice(0, 4).map((req) => (
              <div key={req._id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-800 truncate">
                    {req.employee_name} • {req.type || 'Leave'}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {req.days} days • {req.reason}
                  </div>
                </div>
                <span className="text-[11px] font-bold bg-orange-100 text-orange-700 px-2.5 py-1 rounded-full shrink-0">
                  Pending
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);

// --- 4. ALL EMPLOYEES (FULL CRUD + SEARCH + FILTER + PORTAL MODALS) ---
const AllEmployees = ({
  onInviteViaChat,
  onDataChanged,
}: {
  onInviteViaChat: (prompt: string) => void;
  onDataChanged: () => void;
}) => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [formModalMode, setFormModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const defaultCreateForm = {
    name: '',
    email: '',
    password: '1234',
    department: 'Engineering',
    role: 'employee',
    casual_leaves_left: 12,
    sick_leaves_left: 10,
    onboarding_status: 'Completed',
  };

  const getSavedCreateDraft = () => {
    try {
      const raw = sessionStorage.getItem('add_employee_draft');
      if (raw) return { ...defaultCreateForm, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
    return defaultCreateForm;
  };

  const [formData, setFormData] = useState(getSavedCreateDraft);

  const loadEmps = async () => {
    setLoading(true);
    try {
      const res = await fetchAllEmployees();
      if (res.status === 'success') {
        setEmployees(res.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmps();
  }, []);

  const updateFormData = (updater: Partial<typeof defaultCreateForm>) => {
    setFormData((prev: typeof defaultCreateForm) => {
      const next = { ...prev, ...updater };
      if (formModalMode === 'create') {
        try {
          sessionStorage.setItem('add_employee_draft', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  };

  const openCreateModal = () => {
    setFormData(getSavedCreateDraft());
    setEditingId(null);
    setFormErrors({});
    setFormModalMode('create');
  };

  const openEditModal = (emp: any) => {
    setFormData({
      name: emp.name || '',
      email: emp.email || '',
      password: '',
      department: emp.department || 'General',
      role: emp.role || 'employee',
      casual_leaves_left: emp.casual_leaves_left ?? 12,
      sick_leaves_left: emp.sick_leaves_left ?? 10,
      onboarding_status: emp.onboarding_status || 'Completed',
    });
    setEditingId(emp._id);
    setSelectedEmployee(null);
    setFormErrors({});
    setFormModalMode('edit');
  };

  const validateEmployeeForm = () => {
    const errs: Record<string, string> = {};
    const nameTrim = formData.name.trim();
    const emailTrim = formData.email.trim();
    const deptTrim = formData.department.trim();

    if (nameTrim.length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    } else if (/^\d+$/.test(nameTrim)) {
      errs.name = 'Full name cannot be numbers only.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      errs.email = 'Enter a valid email address.';
    }

    if (deptTrim.length < 2) {
      errs.department = 'Department must be at least 2 characters.';
    }

    if (
      Number.isNaN(formData.casual_leaves_left) ||
      formData.casual_leaves_left < 0 ||
      formData.casual_leaves_left > 60
    ) {
      errs.casual_leaves_left = 'Casual leaves must be between 0 and 60.';
    }

    if (
      Number.isNaN(formData.sick_leaves_left) ||
      formData.sick_leaves_left < 0 ||
      formData.sick_leaves_left > 60
    ) {
      errs.sick_leaves_left = 'Sick leaves must be between 0 and 60.';
    }

    if (formModalMode === 'create' && formData.password.trim().length < 4) {
      errs.password = 'Temporary password must be at least 4 characters.';
    }

    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmployeeForm()) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (formModalMode === 'create') {
        await createEmployee({
          name: formData.name,
          email: formData.email,
          password: formData.password || '1234',
          department: formData.department,
          role: formData.role,
          casual_leaves_left: Number(formData.casual_leaves_left),
          sick_leaves_left: Number(formData.sick_leaves_left),
          onboarding_status: formData.onboarding_status,
        });
        sessionStorage.removeItem('add_employee_draft');
        setFormData(defaultCreateForm);
        setFeedback({ type: 'success', text: `Employee '${formData.name}' created successfully.` });
      } else if (formModalMode === 'edit' && editingId) {
        await updateEmployee(editingId, {
          name: formData.name,
          email: formData.email,
          department: formData.department,
          role: formData.role,
          casual_leaves_left: Number(formData.casual_leaves_left),
          sick_leaves_left: Number(formData.sick_leaves_left),
          onboarding_status: formData.onboarding_status,
        });
        setFeedback({ type: 'success', text: `Updated '${formData.name}' successfully.` });
      }
      setFormModalMode(null);
      await loadEmps();
      onDataChanged();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to save employee record.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    setFeedback(null);
    try {
      await deleteEmployee(deleteTarget._id);
      setEmployees((prev) => prev.filter((e) => e._id !== deleteTarget._id));
      setFeedback({ type: 'success', text: `Deleted employee '${deleteTarget.name}'.` });
      setDeleteTarget(null);
      onDataChanged();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to delete employee.',
      });
    } finally {
      setSaving(false);
    }
  };

  const departments = ['All', ...Array.from(new Set(employees.map((e) => e.department || 'General')))];

  const filteredEmployees = employees.filter((emp) => {
    const matchesDept = selectedDept === 'All' || (emp.department || 'General') === selectedDept;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (emp.name || '').toLowerCase().includes(q) ||
      (emp.email || '').toLowerCase().includes(q) ||
      (emp.role || '').toLowerCase().includes(q) ||
      (emp.department || '').toLowerCase().includes(q) ||
      (emp.employee_id || '').toLowerCase().includes(q);
    return matchesDept && matchesSearch;
  });

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">All Employees ({filteredEmployees.length})</h2>
          <p className="text-sm text-slate-500">Create, view, edit, and manage active employee records.</p>
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
          <div className="relative flex-1 sm:w-60">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, role..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-full text-sm focus:outline-none focus:border-lime-500"
            />
          </div>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-4 py-2 bg-white border border-slate-200 rounded-full text-sm text-slate-700 focus:outline-none focus:border-lime-500"
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'All' ? 'All Departments' : dept}
              </option>
            ))}
          </select>
          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-full text-sm font-bold hover:bg-slate-800 transition-colors shrink-0"
          >
            <Plus size={16} /> Add Employee
          </button>
          <button
            onClick={() => onInviteViaChat('I want to invite a new hire.')}
            className="flex items-center justify-center gap-2 bg-lime-500 text-slate-900 px-4 py-2 rounded-full text-sm font-bold hover:bg-lime-600 transition-colors shrink-0"
          >
            <Bot size={16} /> AI Invite
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-2xl text-sm flex items-center justify-between border ${
            feedback.type === 'success'
              ? 'bg-lime-50 border-lime-200 text-lime-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-bold ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-3xl shadow-sm border border-slate-100 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wider">
            <tr>
              <th className="p-4 font-semibold">Employee</th>
              <th className="p-4 font-semibold">HR ID</th>
              <th className="p-4 font-semibold">Role</th>
              <th className="p-4 font-semibold">Department</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">Loading employees...</td></tr>
            ) : filteredEmployees.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-slate-400">No employees match your filter.</td></tr>
            ) : (
              filteredEmployees.map((emp) => (
                <tr key={emp._id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 flex items-center gap-3">
                    <img
                      src={localStorage.getItem(`profile_pic_${emp._id}`) || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name || 'User')}&background=random`}
                      alt={emp.name}
                      className="w-9 h-9 rounded-full border border-slate-200 object-cover shrink-0"
                    />
                    <div>
                      <span className="font-bold text-slate-700 block text-sm">{emp.name}</span>
                      <span className="text-xs text-slate-400">{emp.email}</span>
                    </div>
                  </td>
                  <td className="p-4 text-xs font-mono text-slate-500">{emp.employee_id || '—'}</td>
                  <td className="p-4 text-sm text-slate-600 capitalize">{emp.role}</td>
                  <td className="p-4 text-sm text-slate-600 capitalize">{emp.department || 'General'}</td>
                  <td className="p-4">
                    <span className="bg-lime-100 text-lime-700 text-xs font-bold px-2.5 py-1 rounded-full">
                      {emp.onboarding_status || 'Active'}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setSelectedEmployee(emp)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-lime-700 bg-slate-100 hover:bg-lime-50 px-2.5 py-1.5 rounded-full transition-colors"
                        title="View Details"
                      >
                        <Eye size={14} /> View
                      </button>
                      <button
                        onClick={() => openEditModal(emp)}
                        className="p-1.5 rounded-full text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Edit Employee"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(emp)}
                        className="p-1.5 rounded-full text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete Employee"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {loading ? (
          <div className="bg-white p-6 rounded-2xl text-center text-slate-400">Loading employees...</div>
        ) : filteredEmployees.length === 0 ? (
          <div className="bg-white p-6 rounded-2xl text-center text-slate-400">No employees match your filter.</div>
        ) : (
          filteredEmployees.map((emp) => (
            <div key={emp._id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={localStorage.getItem(`profile_pic_${emp._id}`) || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name || 'User')}&background=random`}
                    alt={emp.name}
                    className="w-10 h-10 rounded-full border border-slate-200 object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-800 text-sm truncate">{emp.name}</h4>
                    <p className="text-xs text-slate-400 truncate">{emp.email}</p>
                  </div>
                </div>
                <span className="bg-lime-100 text-lime-700 text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0">
                  {emp.onboarding_status || 'Active'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                <span className="capitalize">{emp.department || 'General'} • {emp.role}</span>
                <div className="flex items-center gap-3">
                  <button onClick={() => setSelectedEmployee(emp)} className="font-bold text-lime-700">
                    View
                  </button>
                  <button onClick={() => openEditModal(emp)} className="font-bold text-blue-600">
                    Edit
                  </button>
                  <button onClick={() => setDeleteTarget(emp)} className="font-bold text-red-600">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Employee Details Modal (Portal) */}
      {selectedEmployee &&
        createPortal(
          <div
            onClick={() => setSelectedEmployee(null)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="bg-gradient-to-r from-lime-500 to-green-500 p-6 text-white flex items-start justify-between">
                <div className="flex items-center gap-3.5">
                  <img
                    src={localStorage.getItem(`profile_pic_${selectedEmployee._id}`) || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedEmployee.name || 'User')}&background=ffffff&color=4d7c0f`}
                    alt={selectedEmployee.name}
                    className="w-14 h-14 rounded-full border-2 border-white/80 shadow-md object-cover"
                  />
                  <div>
                    <h3 className="font-bold text-lg leading-tight">{selectedEmployee.name}</h3>
                    <p className="text-xs text-white/90 capitalize mt-0.5">
                      {selectedEmployee.role} • {selectedEmployee.department || 'General'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedEmployee(null)}
                  className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
                  aria-label="Close modal"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 block">Employee ID</span>
                    <span className="font-bold text-slate-800 font-mono">{selectedEmployee.employee_id || 'N/A'}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 block">Onboarding</span>
                    <span className="font-bold text-lime-700">{selectedEmployee.onboarding_status || 'Completed'}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 block">Casual Leaves</span>
                    <span className="font-bold text-slate-800">{selectedEmployee.casual_leaves_left ?? 0} days</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-xs text-slate-400 block">Sick Leaves</span>
                    <span className="font-bold text-slate-800">{selectedEmployee.sick_leaves_left ?? 0} days</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-sm flex items-center gap-2.5 text-slate-600">
                  <Mail size={16} className="text-lime-600 shrink-0" />
                  <span className="truncate">{selectedEmployee.email}</span>
                </div>
                <div className="flex gap-2.5">
                  <button
                    onClick={() => openEditModal(selectedEmployee)}
                    className="flex-1 py-2.5 rounded-full bg-lime-500 text-slate-900 text-sm font-bold hover:bg-lime-600 transition-colors"
                  >
                    Edit Employee
                  </button>
                  <button
                    onClick={() => setSelectedEmployee(null)}
                    className="flex-1 py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Create / Edit Employee Modal (Portal) */}
      {formModalMode &&
        createPortal(
          <div
            onClick={() => setFormModalMode(null)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-lg text-slate-800">
                  {formModalMode === 'create' ? 'Add New Employee' : 'Edit Employee'}
                </h3>
                <button
                  onClick={() => setFormModalMode(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleFormSubmit} noValidate className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => updateFormData({ name: e.target.value })}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${formErrors.name ? 'border-red-400' : 'border-slate-200'}`}
                    />
                    {formErrors.name && <p className="text-xs text-red-500 mt-1">{formErrors.name}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => updateFormData({ email: e.target.value })}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${formErrors.email ? 'border-red-400' : 'border-slate-200'}`}
                    />
                    {formErrors.email && <p className="text-xs text-red-500 mt-1">{formErrors.email}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Department *</label>
                    <input
                      type="text"
                      required
                      value={formData.department}
                      onChange={(e) => updateFormData({ department: e.target.value })}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${formErrors.department ? 'border-red-400' : 'border-slate-200'}`}
                    />
                    {formErrors.department && <p className="text-xs text-red-500 mt-1">{formErrors.department}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Onboarding Status</label>
                    <select
                      value={formData.onboarding_status}
                      onChange={(e) => updateFormData({ onboarding_status: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500"
                    >
                      <option value="Completed">Completed</option>
                      <option value="Pending">Pending</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Casual Leaves</label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      value={formData.casual_leaves_left}
                      onChange={(e) => updateFormData({ casual_leaves_left: Number(e.target.value) })}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${formErrors.casual_leaves_left ? 'border-red-400' : 'border-slate-200'}`}
                    />
                    {formErrors.casual_leaves_left && <p className="text-xs text-red-500 mt-1">{formErrors.casual_leaves_left}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Sick Leaves</label>
                    <input
                      type="number"
                      min="0"
                      max="60"
                      value={formData.sick_leaves_left}
                      onChange={(e) => updateFormData({ sick_leaves_left: Number(e.target.value) })}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${formErrors.sick_leaves_left ? 'border-red-400' : 'border-slate-200'}`}
                    />
                    {formErrors.sick_leaves_left && <p className="text-xs text-red-500 mt-1">{formErrors.sick_leaves_left}</p>}
                  </div>
                </div>
                {formModalMode === 'create' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Temporary Password *</label>
                    <input
                      type="text"
                      required
                      value={formData.password}
                      onChange={(e) => updateFormData({ password: e.target.value })}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${formErrors.password ? 'border-red-400' : 'border-slate-200'}`}
                    />
                    {formErrors.password && <p className="text-xs text-red-500 mt-1">{formErrors.password}</p>}
                  </div>
                )}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setFormModalMode(null)}
                    className="flex-1 py-2.5 rounded-full bg-slate-100 text-slate-700 text-sm font-bold hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : formModalMode === 'create' ? 'Create Employee' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Delete Confirmation Modal (Portal) */}
      {deleteTarget &&
        createPortal(
          <div
            onClick={() => setDeleteTarget(null)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 space-y-4"
            >
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <Trash2 size={22} />
              </div>
              <div className="text-center space-y-1">
                <h3 className="font-bold text-lg text-slate-800">Delete Employee?</h3>
                <p className="text-sm text-slate-500">
                  Are you sure you want to remove <span className="font-bold text-slate-700">{deleteTarget.name}</span>? This cannot be undone.
                </p>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 py-2.5 rounded-full bg-slate-100 text-slate-700 text-sm font-bold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-full bg-red-600 text-white text-sm font-bold hover:bg-red-700 disabled:opacity-50"
                >
                  {saving ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

// --- 5. NOTIFICATIONS & APPROVALS (TICKETS + GUARDRAILS + LEAVES) ---
const NotificationsPage = ({ onDataChanged }: { onDataChanged: () => void }) => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'tickets' | 'approvals' | 'leaves'>('tickets');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [tRes, aRes, lRes] = await Promise.all([
        fetchTickets(),
        fetchPendingApprovals(),
        fetchLeaveRequests(),
      ]);
      if (tRes.status === 'success') {
        setTickets((tRes.data || []).filter((req: any) => req.status === 'Pending'));
      }
      if (aRes.status === 'success') {
        setApprovals((aRes.data || []).filter((a: any) => a.status !== 'REJECTED'));
      }
      if (lRes.status === 'success') {
        setLeaves((lRes.data || []).filter((l: any) => l.status !== 'REJECTED'));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleTicket = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      await updateTicketStatus(id, status);
      setTickets((prev) => prev.filter((req) => req._id !== id));
      setFeedback(`Ticket marked as ${status}.`);
      onDataChanged();
    } catch {
      setFeedback('Failed to update ticket status.');
    }
  };

  const handleGuardrail = async (trxId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await handleApprovalAction(trxId, status);
      setApprovals((prev) => prev.filter((a) => a.trx_id !== trxId));
      setFeedback(`Sensitive transaction ${trxId} ${status.toLowerCase()}.`);
      onDataChanged();
    } catch {
      setFeedback('Failed to process approval.');
    }
  };

  const handleLeave = async (reqId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await handleLeaveAction(reqId, status);
      setLeaves((prev) => prev.filter((l) => l.req_id !== reqId));
      setFeedback(`Leave request ${reqId} ${status.toLowerCase()}.`);
      onDataChanged();
    } catch {
      setFeedback('Failed to process leave request.');
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Approvals & Alerts</h2>
          <p className="text-sm text-slate-500">Review pending employee tickets, AI guardrail locks, and leave requests.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('tickets')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
              activeTab === 'tickets' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Tickets ({tickets.length})
          </button>
          <button
            onClick={() => setActiveTab('approvals')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
              activeTab === 'approvals' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Guardrails ({approvals.length})
          </button>
          <button
            onClick={() => setActiveTab('leaves')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors ${
              activeTab === 'leaves' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}
          >
            Leaves ({leaves.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-lime-50 border border-lime-200 text-lime-800 px-4 py-3 rounded-2xl text-sm flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-bold">Dismiss</button>
        </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden min-h-[280px]">
        {activeTab === 'tickets' && (
          tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <CheckCircle size={44} className="mb-3 text-slate-200" />
              <p className="text-sm">All caught up! No pending tickets.</p>
            </div>
          ) : (
            tickets.map((req) => (
              <div key={req._id} className="flex flex-col sm:flex-row sm:items-start gap-4 p-5 sm:p-6 bg-orange-50/40 border-b border-orange-100">
                <div className="p-2.5 bg-orange-100 text-orange-600 rounded-full w-fit"><BellRing size={20} /></div>
                <div className="flex-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-slate-800 text-sm">New {req.type || 'Leave'} Request</h4>
                    <span className="text-xs text-slate-400 font-medium">{req.date}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1 mb-4 leading-relaxed">
                    <span className="font-bold text-slate-800">{req.employee_name}</span> ({req.role}) requested{' '}
                    <span className="font-bold text-slate-800">{req.days} days</span> for "{req.reason}".
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    <button onClick={() => handleTicket(req._id, 'Approved')} className="bg-slate-900 text-white text-xs px-5 py-2 rounded-full font-bold hover:bg-slate-700">
                      Approve
                    </button>
                    <button onClick={() => handleTicket(req._id, 'Rejected')} className="bg-white border border-slate-200 text-slate-600 text-xs px-5 py-2 rounded-full font-bold hover:bg-red-50 hover:text-red-600">
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )
        )}

        {activeTab === 'approvals' && (
          approvals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <ShieldAlert size={44} className="mb-3 text-slate-200" />
              <p className="text-sm">No sensitive AI transactions awaiting approval.</p>
            </div>
          ) : (
            approvals.map((item) => (
              <div key={item._id || item.trx_id} className="flex flex-col sm:flex-row sm:items-start gap-4 p-5 sm:p-6 bg-red-50/30 border-b border-red-100">
                <div className="p-2.5 bg-red-100 text-red-600 rounded-full w-fit"><ShieldAlert size={20} /></div>
                <div className="flex-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-slate-800 text-sm uppercase">{item.action} • {item.trx_id}</h4>
                    <span className="text-xs font-mono text-slate-500">{item.emp_id}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1 mb-4">{item.details}</p>
                  <div className="flex flex-wrap gap-2.5">
                    <button onClick={() => handleGuardrail(item.trx_id, 'APPROVED')} className="bg-slate-900 text-white text-xs px-5 py-2 rounded-full font-bold hover:bg-slate-700">
                      Approve Action
                    </button>
                    <button onClick={() => handleGuardrail(item.trx_id, 'REJECTED')} className="bg-white border border-slate-200 text-slate-600 text-xs px-5 py-2 rounded-full font-bold hover:bg-red-50 hover:text-red-600">
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )
        )}

        {activeTab === 'leaves' && (
          leaves.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <CheckCircle size={44} className="mb-3 text-slate-200" />
              <p className="text-sm">No pending leave requests in queue.</p>
            </div>
          ) : (
            leaves.map((lv) => (
              <div key={lv._id || lv.req_id} className="flex flex-col sm:flex-row sm:items-start gap-4 p-5 sm:p-6 border-b border-slate-100">
                <div className="p-2.5 bg-lime-100 text-lime-700 rounded-full w-fit"><CalendarIcon size={20} /></div>
                <div className="flex-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-slate-800 text-sm">{lv.employee_name || lv.emp_id}</h4>
                    <span className="text-xs text-slate-400">{lv.start_date} – {lv.end_date}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1 mb-4">{lv.reason}</p>
                  <div className="flex flex-wrap gap-2.5">
                    <button onClick={() => handleLeave(lv.req_id, 'APPROVED')} className="bg-slate-900 text-white text-xs px-5 py-2 rounded-full font-bold hover:bg-slate-700">
                      Approve Leave
                    </button>
                    <button onClick={() => handleLeave(lv.req_id, 'REJECTED')} className="bg-white border border-slate-200 text-slate-600 text-xs px-5 py-2 rounded-full font-bold hover:bg-red-50 hover:text-red-600">
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
};

// --- 6. POLICIES & DOCS (CONNECTED TO PINECONE + MONGODB) ---
const SettingsPage = ({ onPolicyChanged }: { onPolicyChanged: () => void }) => {
  const [policies, setPolicies] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPolicies = async () => {
    try {
      const [pRes, dRes] = await Promise.all([fetchActivePolicies(), fetchPolicyDrafts()]);
      if (pRes.status === 'success') setPolicies(pRes.data || []);
      if (dRes.status === 'success') setDrafts(dRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setStatusMsg(null);
    try {
      const res = await uploadPolicyDocument(file);
      setStatusMsg(res.message || `Uploaded ${file.name} to Pinecone.`);
      await loadPolicies();
      onPolicyChanged();
    } catch (err: any) {
      setStatusMsg(err?.response?.data?.detail || 'Failed to upload policy PDF.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: string, filename: string) => {
    try {
      await deletePolicyDocument(id);
      setPolicies((prev) => prev.filter((p) => p._id !== id));
      setStatusMsg(`Deleted '${filename}' from Knowledge Base.`);
      onPolicyChanged();
    } catch {
      setStatusMsg('Failed to delete policy.');
    }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Policies & Knowledge Base</h2>
        <p className="text-sm text-slate-500">Upload official PDF policies to Pinecone RAG and manage AI policy drafts.</p>
      </div>

      {statusMsg && (
        <div className="bg-lime-50 border border-lime-200 text-lime-800 px-4 py-3 rounded-2xl text-sm flex items-center justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg(null)} className="text-xs font-bold">Dismiss</button>
        </div>
      )}

      {/* Upload Box */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl shrink-0"><FileText size={24} /></div>
          <div className="flex-1 w-full">
            <h3 className="font-bold text-slate-800 text-lg">Upload Company Policy PDF</h3>
            <p className="text-slate-500 text-sm mt-1 mb-5">
              PDFs are chunked, embedded into Pinecone, and stored in MongoDB for the AI Copilot.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-6 sm:p-8 text-center hover:bg-slate-50 hover:border-lime-400 transition-colors cursor-pointer disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 size={32} className="mx-auto text-lime-600 mb-2 animate-spin" />
              ) : (
                <Upload size={32} className="mx-auto text-slate-300 mb-2" />
              )}
              <p className="text-sm font-medium text-slate-700">
                {uploading ? 'Vectorizing PDF into Pinecone...' : 'Click to select a PDF policy document'}
              </p>
            </button>
          </div>
        </div>
      </div>

      {/* Active Policies */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <h3 className="font-bold text-slate-800 text-lg">Active Vectorized Policies ({policies.length})</h3>
        {policies.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">No active policy PDFs uploaded yet.</p>
        ) : (
          <div className="space-y-3">
            {policies.map((pol) => (
              <div key={pol._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText size={18} className="text-lime-600 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-800 truncate">{pol.filename}</p>
                    <p className="text-xs text-lime-700 font-medium">{pol.status || 'Active Vectorized'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={getPolicyDownloadUrl(pol._id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <Download size={14} /> Download
                  </a>
                  <button
                    onClick={() => handleDelete(pol._id, pol.filename)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-red-200 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Policy Drafts */}
      {drafts.length > 0 && (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
          <h3 className="font-bold text-slate-800 text-lg">AI Policy Drafts ({drafts.length})</h3>
          <div className="space-y-3">
            {drafts.map((draft) => (
              <div key={draft._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-sm text-slate-800">{draft.title}</h4>
                  <span className="text-xs font-bold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full">
                    {draft.target_audience || 'All'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 whitespace-pre-line">{draft.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// --- 7. PROFILE ---
const Profile = ({
  hrData,
  empCount,
  pendingCount,
  policyCount,
  onNavigate,
}: {
  hrData: any;
  empCount: number;
  pendingCount: number;
  policyCount: number;
  onNavigate: (page: string) => void;
}) => (
  <div className="w-full space-y-6">
    <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-lime-50 rounded-full -mr-20 -mt-20 opacity-50" />
      <img
        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(hrData?.name || 'HR')}&background=84cc16&color=fff&size=150`}
        className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-white shadow-xl relative z-10"
        alt="Profile"
      />
      <div className="flex-1 text-center md:text-left relative z-10 pt-2">
        <div className="inline-flex items-center gap-1.5 bg-lime-100 text-lime-800 text-xs font-bold px-3 py-1 rounded-full mb-2">
          <ShieldCheck size={14} /> HR Admin Clearance
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">{hrData?.name || 'HR Administrator'}</h1>
        <p className="text-lime-600 font-medium text-base sm:text-lg mb-4 capitalize">{hrData?.role || 'HR Manager'}</p>
        <div className="flex flex-wrap justify-center md:justify-start gap-2.5 text-slate-500 text-xs sm:text-sm">
          <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
            <Briefcase size={14} className="text-lime-600" /> {hrData?.department || 'Human Resources'}
          </span>
          <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
            <Mail size={14} className="text-lime-600" /> {hrData?.email || 'hr@innvoix.com'}
          </span>
          {hrData?.employee_id && (
            <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100 font-mono">
              <User size={14} className="text-lime-600" /> {hrData.employee_id}
            </span>
          )}
        </div>
      </div>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-5">
        <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
          <User size={20} className="text-lime-600" /> Account & HR Details
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold uppercase text-slate-400 block">Official HR ID</span>
            <span className="font-bold text-slate-800 font-mono mt-1 block">{hrData?.employee_id || 'hr_admin'}</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold uppercase text-slate-400 block">Department</span>
            <span className="font-bold text-slate-800 capitalize mt-1 block">{hrData?.department || 'Human Resources'}</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold uppercase text-slate-400 block">Organization</span>
            <span className="font-bold text-slate-800 mt-1 flex items-center gap-1.5">
              <Building2 size={14} className="text-lime-600" /> Innvoix Systems
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-xs font-bold uppercase text-slate-400 block">Account Status</span>
            <span className="font-bold text-lime-700 mt-1 block">Active • Full Access</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-5">
        <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
          <ShieldCheck size={20} className="text-lime-600" /> Leave & Admin Overview
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-lime-50/70 border border-lime-100 text-center">
            <span className="text-2xl font-bold text-slate-800 block">{hrData?.casual_leaves_left ?? 12}</span>
            <span className="text-xs text-slate-500">Casual Leaves</span>
          </div>
          <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-100 text-center">
            <span className="text-2xl font-bold text-slate-800 block">{hrData?.sick_leaves_left ?? 10}</span>
            <span className="text-xs text-slate-500">Sick Leaves</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center col-span-2 sm:col-span-1">
            <span className="text-2xl font-bold text-slate-800 block">{empCount}</span>
            <span className="text-xs text-slate-500">Employees</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            onClick={() => onNavigate('employees')}
            className="px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
          >
            Manage Employees ({empCount})
          </button>
          <button
            onClick={() => onNavigate('notifications')}
            className="px-4 py-2 rounded-full bg-orange-100 text-orange-800 text-xs font-bold hover:bg-orange-200 transition-colors"
          >
            Pending Approvals ({pendingCount})
          </button>
          <button
            onClick={() => onNavigate('settings')}
            className="px-4 py-2 rounded-full bg-blue-100 text-blue-800 text-xs font-bold hover:bg-blue-200 transition-colors"
          >
            Active Policies ({policyCount})
          </button>
        </div>
      </div>
    </div>
  </div>
);

// --- MAIN HR DASHBOARD COMPONENT ---
interface HRDashboardProps {
  onLogout: () => void;
}

const HRDashboard: React.FC<HRDashboardProps> = ({ onLogout }) => {
  const { page } = useParams<{ page?: string }>();
  const navigate = useNavigate();
  const activePage = page || 'dashboard';
  const setActivePage = (nextPage: string) => navigate(`/hr/${nextPage}`);
  const [chatPrompt, setChatPrompt] = useState<string | undefined>(undefined);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hrData, setHrData] = useState<any>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [policyCount, setPolicyCount] = useState(0);
  const [recentTickets, setRecentTickets] = useState<any[]>([]);

  const loadDashboardMetrics = async () => {
    const userId = localStorage.getItem('current_user_id');
    if (userId) {
      try {
        const profileRes = await fetchUserProfile(userId);
        if (profileRes.status === 'success') {
          setHrData(profileRes.data);
          if (profileRes.data.preferences?.compact_sidebar !== undefined) {
            setIsSidebarCollapsed(Boolean(profileRes.data.preferences.compact_sidebar));
          }
        }
      } catch (err) {
        console.error(err);
      }
    }

    try {
      const [ticketsRes, approvalsRes, empRes, polRes] = await Promise.all([
        fetchTickets(),
        fetchPendingApprovals(),
        fetchAllEmployees(),
        fetchActivePolicies(),
      ]);

      const pendingTicketList =
        ticketsRes.status === 'success'
          ? (ticketsRes.data || []).filter((t: any) => t.status === 'Pending')
          : [];
      setRecentTickets(pendingTicketList);

      const pendingApprovals =
        approvalsRes.status === 'success'
          ? (approvalsRes.data || []).filter((a: any) => a.status !== 'REJECTED').length
          : 0;
      setPendingCount(pendingTicketList.length + pendingApprovals);

      if (empRes.status === 'success') setEmployeeCount((empRes.data || []).length);
      if (polRes.status === 'success') setPolicyCount((polRes.data || []).length);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadDashboardMetrics();
  }, [activePage]);

  const handleNavigate = (nextPage: string, prompt?: string) => {
    setChatPrompt(prompt);
    navigate(`/hr/${nextPage}`);
  };

  const fallbackUser = { name: 'HR Admin', role: 'hr', image: 'https://ui-avatars.com/api/?name=HR' };
  const currentUser = hrData
    ? {
        name: hrData.name,
        role: hrData.role,
        image: hrData.has_avatar
          ? getUserAvatarUrl(hrData.id)
          : `https://ui-avatars.com/api/?name=${encodeURIComponent(hrData.name)}&background=84cc16&color=fff`,
      }
    : fallbackUser;

  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardOverview
            onNavigate={handleNavigate}
            pendingCount={pendingCount}
            empCount={employeeCount}
            policyCount={policyCount}
            recentTickets={recentTickets}
          />
        );
      case 'chat':
        return <AIChatPage userId={hrData?.employee_id || 'emp_108'} initialPrompt={chatPrompt} />;
      case 'employees':
        return (
          <AllEmployees
            onInviteViaChat={(p) => handleNavigate('chat', p)}
            onDataChanged={loadDashboardMetrics}
          />
        );
      case 'calendar':
        return <CalendarPage onNavigate={handleNavigate} timezone={hrData?.preferences?.timezone} />;
      case 'notifications':
        return <NotificationsPage onDataChanged={loadDashboardMetrics} />;
      case 'policies':
        return <SettingsPage onPolicyChanged={loadDashboardMetrics} />;
      case 'settings':
        return (
          <SettingsSection
            userData={hrData}
            onPreferencesSaved={(prefs) => {
              setIsSidebarCollapsed(Boolean(prefs.compact_sidebar));
              setHrData((prev: any) => (prev ? { ...prev, preferences: prefs } : prev));
            }}
            onLogout={onLogout}
          />
        );
      case 'profile':
        return (
          <ProfileSection
            userData={hrData}
            isHR
            onProfileUpdated={(updated) => setHrData(updated)}
            extraStats={
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  onClick={() => handleNavigate('employees')}
                  className="px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
                >
                  Manage Employees ({employeeCount})
                </button>
                <button
                  onClick={() => handleNavigate('notifications')}
                  className="px-4 py-2 rounded-full bg-orange-100 text-orange-800 text-xs font-bold hover:bg-orange-200 transition-colors"
                >
                  Pending Approvals ({pendingCount})
                </button>
                <button
                  onClick={() => handleNavigate('policies')}
                  className="px-4 py-2 rounded-full bg-blue-100 text-blue-800 text-xs font-bold hover:bg-blue-200 transition-colors"
                >
                  Active Policies ({policyCount})
                </button>
              </div>
            }
          />
        );
      default:
        return (
          <DashboardOverview
            onNavigate={handleNavigate}
            pendingCount={pendingCount}
            empCount={employeeCount}
            policyCount={policyCount}
            recentTickets={recentTickets}
          />
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] font-sans text-slate-900 relative">
      <Sidebar
        activePage={activePage}
        setActivePage={(p) => handleNavigate(p)}
        onLogout={onLogout}
        role="hr"
        user={currentUser}
        isCollapsed={isSidebarCollapsed}
        toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className={`flex-1 min-w-0 p-4 sm:p-6 md:p-8 transition-all duration-300 ml-0 ${isSidebarCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <header className="mb-4 sm:mb-6 flex justify-between md:justify-end items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              onClick={() => setActivePage('notifications')}
              className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-200 text-slate-500 hover:text-lime-600 hover:border-lime-200 transition-all relative"
              aria-label="Notifications"
            >
              <BellRing size={20} />
              {pendingCount > 0 && hrData?.preferences?.leave_alerts !== false && (
                <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border border-white" />
              )}
            </button>
            <div className="h-8 w-px bg-slate-200 hidden sm:block" />
            <div className="text-right hidden md:block">
              <p className="text-sm font-bold text-slate-700">{currentUser.name}</p>
              <p className="text-xs text-slate-400 capitalize">{currentUser.role}</p>
            </div>
            <img
              src={currentUser.image}
              className="w-10 h-10 rounded-full border-2 border-white shadow-sm cursor-pointer"
              onClick={() => setActivePage('profile')}
              alt="profile"
            />
          </div>
        </header>
        <div>{renderContent()}</div>
      </main>
    </div>
  );
};

export default HRDashboard;
