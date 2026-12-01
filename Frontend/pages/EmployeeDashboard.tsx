import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ProfileSection, SettingsSection } from '../components/ProfileAndSettings';
import {
  User,
  MapPin,
  BellRing,
  CheckCircle,
  FileText,
  Clock,
  Send,
  MessageSquare,
  Camera,
  X,
  Plus,
  AlertCircle,
  Bot,
  Calendar as CalendarIcon,
  Search,
  Mail,
  Loader2,
  Paperclip,
  Menu,
  Briefcase,
} from 'lucide-react';
import {
  sendMessageToBackend,
  fetchUserProfile,
  getUserAvatarUrl,
  fetchTickets,
  createTicket,
  fetchAllEmployees,
  uploadDocumentToBackend,
} from '../services/api';

// --- DATA TYPES ---
interface EmployeeData {
  id: string;
  employee_id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  image: string;
  leaves: { casual: number; sick: number };
}

interface ChatMessage {
  id: number;
  sender: 'ai' | 'user';
  text: string;
  attachment?: string;
}

// --- 1. FULL PAGE AI CHAT COMPONENT (PERSISTENT & ATTACHMENTS) ---
const AIChatPage = ({
  userId,
  messages,
  setMessages,
}: {
  userId: string;
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
}) => {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [thinkingStep, setThinkingStep] = useState('Analyzing request...');

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!loading) return;
    const steps = [
      'Analyzing request...',
      'Searching HR Knowledge Base...',
      'Querying MongoDB...',
      'Formulating response...',
    ];
    let stepIndex = 0;
    const interval = setInterval(() => {
      stepIndex = (stepIndex + 1) % steps.length;
      setThinkingStep(steps[stepIndex]);
    }, 1500);
    return () => clearInterval(interval);
  }, [loading]);

  const handleSend = async (customPrompt?: string) => {
    const userMsgText = (customPrompt ?? inputText).trim();
    const fileToSend = customPrompt ? null : pendingFile;
    if (!userMsgText && !fileToSend) return;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        sender: 'user',
        text: userMsgText,
        attachment: fileToSend ? fileToSend.name : undefined,
      },
    ]);

    if (!customPrompt) setInputText('');
    setPendingFile(null);
    setLoading(true);

    try {
      let combinedResponse = '';

      if (fileToSend) {
        setThinkingStep('Uploading document to secure vault...');
        const uploadRes = await uploadDocumentToBackend(userId, 'Onboarding Document', fileToSend);
        combinedResponse += `✅ ${uploadRes.message}\n\n`;
      }

      if (userMsgText) {
        setThinkingStep('Calling Agentic Tools...');
        const chatRes = await sendMessageToBackend(userMsgText, userId);
        combinedResponse += chatRes;
      } else if (fileToSend) {
        combinedResponse += 'I have securely saved your document to your HR profile. Is there anything else you need?';
      }

      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'ai', text: combinedResponse.trim() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, sender: 'ai', text: '❌ System Error: Failed to process your request.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPendingFile(e.target.files[0]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const quickPrompts = [
    'What is my leave balance?',
    'Check upcoming holidays this month',
    'What is the remote work policy?',
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-9.5rem)] md:h-[calc(100vh-8.5rem)] bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden w-full relative">
      {/* HEADER */}
      <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white z-10 relative">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-lime-400 to-green-500 flex items-center justify-center text-white shadow-md shadow-lime-200 shrink-0">
            <Bot size={22} />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-800">HR Copilot</h2>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-xs sm:text-sm text-slate-500">Agentic AI Online</span>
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

      {/* CHAT HISTORY */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6 bg-slate-50/50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-3 max-w-[90%] sm:max-w-[80%] ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.sender === 'user' ? 'hidden' : 'bg-lime-100 text-lime-600'}`}>
                {msg.sender === 'ai' && <Bot size={16} />}
              </div>
              <div className={`flex flex-col gap-2 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                {msg.attachment && (
                  <div className="bg-slate-800 border border-slate-700 rounded-xl p-3 flex items-center gap-3 shadow-sm w-max max-w-full">
                    <div className="bg-slate-700 p-2 rounded-lg text-lime-400"><FileText size={20} /></div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate max-w-[180px] sm:max-w-[220px]">{msg.attachment}</p>
                      <p className="text-xs text-slate-400">Document Upload</p>
                    </div>
                  </div>
                )}
                {msg.text && (
                  <div
                    className={`p-3.5 sm:p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                      msg.sender === 'user'
                        ? 'bg-slate-900 text-white rounded-tr-sm'
                        : 'bg-white text-slate-700 border border-slate-100 rounded-tl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[90%] sm:max-w-[80%] flex-row">
              <div className="w-8 h-8 rounded-full bg-lime-100 text-lime-600 flex items-center justify-center shrink-0">
                <Bot size={16} />
              </div>
              <div className="p-3.5 bg-white border border-slate-100 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-3">
                <Loader2 size={16} className="text-lime-500 animate-spin" />
                <span className="text-sm text-slate-500 font-medium animate-pulse">{thinkingStep}</span>
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* INPUT AREA */}
      <div className="p-3 sm:p-4 bg-white border-t border-slate-100 flex flex-col gap-2.5">
        {pendingFile && (
          <div className="flex items-center justify-between bg-lime-50 border border-lime-200 rounded-xl p-2.5 w-max max-w-full shadow-sm mx-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="bg-lime-200 text-lime-700 p-1.5 rounded-lg shrink-0"><Paperclip size={16} /></div>
              <span className="text-sm font-bold text-slate-700 max-w-[180px] sm:max-w-[240px] truncate">{pendingFile.name}</span>
            </div>
            <button onClick={() => setPendingFile(null)} className="ml-3 text-slate-400 hover:text-red-500 transition-colors">
              <X size={18} />
            </button>
          </div>
        )}

        <div className="flex gap-2 sm:gap-3 items-end bg-slate-50 p-2 rounded-3xl border border-slate-200 focus-within:border-lime-500 transition-all">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 shrink-0 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm mb-0.5"
            title="Attach file or image"
          >
            <Plus size={20} />
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            accept="image/*,.pdf,.doc,.docx"
          />

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={pendingFile ? 'Add a message to this file...' : 'Ask HR Copilot anything...'}
            className="flex-1 bg-transparent px-2 py-2.5 text-sm sm:text-base text-slate-700 focus:outline-none resize-none max-h-32 min-h-[44px]"
            rows={1}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />

          <button
            onClick={() => handleSend()}
            disabled={(!inputText.trim() && !pendingFile) || loading}
            className="w-10 h-10 shrink-0 bg-lime-500 hover:bg-lime-600 disabled:bg-slate-300 text-white rounded-full flex items-center justify-center transition-all shadow-md mb-0.5"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-400 font-medium">
          HR Agentic AI can make mistakes. Please verify sensitive actions.
        </p>
      </div>
    </div>
  );
};

// --- 2. CALENDAR PAGE COMPONENT ---
const CalendarPage = ({ setActivePage, timezone }: { setActivePage: (p: string) => void; timezone?: string }) => {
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
          onClick={() => setActivePage('notifications')}
          className="w-full sm:w-auto justify-center bg-lime-500 hover:bg-lime-600 text-slate-900 px-5 py-2.5 rounded-full font-bold text-sm shadow-md shadow-lime-100 transition-all flex items-center gap-2"
        >
          <CalendarIcon size={16} /> Apply for Leave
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
const EmployeeDashboardOverview = ({
  employeeData,
  setActivePage,
}: {
  employeeData: EmployeeData | null;
  setActivePage: (p: string) => void;
}) => {
  if (!employeeData) {
    return (
      <div className="p-16 text-slate-400 flex justify-center items-center">
        <Loader2 className="animate-spin h-8 w-8 text-lime-500" />
      </div>
    );
  }

  const totalLeaves = employeeData.leaves.casual + employeeData.leaves.sick;

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Dashboard</h2>
          <p className="text-sm text-slate-500">Welcome back, here is what's happening today.</p>
        </div>
        <button
          onClick={() => setActivePage('chat')}
          className="w-full sm:w-auto justify-center bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-slate-200 transition-all flex items-center gap-2"
        >
          <MessageSquare size={18} className="text-lime-400" /> Ask AI Copilot
        </button>
      </div>

      <div className="relative bg-gradient-to-r from-lime-500 via-green-500 to-emerald-500 rounded-3xl p-6 sm:p-8 shadow-lg overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-white opacity-20 rounded-full blur-2xl" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-lime-200 opacity-20 rounded-full blur-3xl" />

        <div className="relative z-10 max-w-lg w-full">
          <div className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md border border-white/30 rounded-full text-white text-xs font-bold uppercase tracking-wider mb-3">
            Employee Portal
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-2 leading-tight">
            Hi, {employeeData.name.split(' ')[0]}!
          </h2>
          <p className="text-white/90 text-base sm:text-lg mb-6">
            {employeeData.department} • Ready for a productive day?
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setActivePage('calendar')}
              className="bg-white text-green-700 px-5 py-2.5 rounded-full text-sm font-bold shadow-md hover:scale-105 transition-transform flex items-center gap-2"
            >
              <CalendarIcon size={16} /> View Schedule
            </button>
            <button
              onClick={() => setActivePage('notifications')}
              className="bg-black/20 backdrop-blur-sm text-white border border-white/30 px-5 py-2.5 rounded-full text-sm font-bold hover:bg-black/30 transition-all"
            >
              Apply Leave
            </button>
          </div>
        </div>

        <div className="relative z-10 hidden md:block shrink-0">
          <img
            src={employeeData.image}
            alt={employeeData.name}
            className="w-40 h-40 object-cover rounded-full border-4 border-white/40 shadow-2xl"
          />
          <div className="absolute -bottom-2 -left-4 bg-white p-2.5 rounded-2xl shadow-xl flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-lime-100 flex items-center justify-center text-lime-600">
              <CheckCircle size={16} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Status</p>
              <p className="text-sm font-bold text-slate-800">Active</p>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-bold text-slate-800 mb-4">Your Leave Balance</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm text-center hover:shadow-md transition-all">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-gradient-to-b from-lime-400 to-lime-600 rounded-full mb-4 flex items-center justify-center text-white font-bold text-2xl">
              {employeeData.leaves.casual}
            </div>
            <h4 className="font-bold text-slate-700 text-base sm:text-lg">Casual Leave</h4>
            <p className="text-xs sm:text-sm text-slate-400">Days Remaining</p>
          </div>
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm text-center hover:shadow-md transition-all">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-gradient-to-b from-orange-400 to-orange-500 rounded-full mb-4 flex items-center justify-center text-white font-bold text-2xl">
              {employeeData.leaves.sick}
            </div>
            <h4 className="font-bold text-slate-700 text-base sm:text-lg">Sick Leave</h4>
            <p className="text-xs sm:text-sm text-slate-400">Days Remaining</p>
          </div>
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm text-center hover:shadow-md transition-all">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-gradient-to-b from-slate-700 to-slate-900 rounded-full mb-4 flex items-center justify-center text-white font-bold text-2xl">
              {totalLeaves}
            </div>
            <h4 className="font-bold text-slate-700 text-base sm:text-lg">Total Available</h4>
            <p className="text-xs sm:text-sm text-slate-400">Combined Balance</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- 4. LEAVE & NOTIFICATIONS PAGE (REAL MONGODB DATA) ---
const NotificationsPage = ({ employeeData }: { employeeData: EmployeeData | null }) => {
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState('');
  const [days, setDays] = useState('');
  const [reason, setReason] = useState('');
  const [myRequests, setMyRequests] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const loadTickets = async () => {
      if (!employeeData) return;
      try {
        const response = await fetchTickets();
        if (response.status === 'success') {
          const myTix = (response.data || []).filter((req: any) => req.employee_id === employeeData.id);
          setMyRequests(myTix);
        }
      } catch (err) {
        console.error('Error loading tickets:', err);
      }
    };
    if (activeTab === 'history') loadTickets();
  }, [activeTab, employeeData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!days || !reason.trim() || !startDate) {
      setFeedback({ type: 'error', text: 'Please fill in Leave Type, Start Date, Days, and Reason.' });
      return;
    }
    if (!employeeData) {
      setFeedback({ type: 'error', text: 'User profile is still loading. Please wait a moment.' });
      return;
    }

    setSubmitting(true);
    try {
      await createTicket({
        employee_id: employeeData.id,
        employee_name: employeeData.name,
        type: leaveType,
        startDate,
        days,
        reason: reason.trim(),
        role: employeeData.role,
      });
      setFeedback({ type: 'success', text: 'Leave request sent to HR for approval!' });
      setDays('');
      setReason('');
      setStartDate('');
      setActiveTab('history');
    } catch {
      setFeedback({ type: 'error', text: 'Failed to send request. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden w-full">
      <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-white">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-800">Leave & Alerts</h2>
          <p className="text-xs sm:text-sm text-slate-500">Submit leave requests and track HR approval status.</p>
        </div>
        <div className="flex bg-slate-100 rounded-full p-1 border border-slate-200 w-fit">
          <button
            onClick={() => setActiveTab('new')}
            className={`px-4 py-1.5 text-xs sm:text-sm font-bold rounded-full transition-all ${
              activeTab === 'new' ? 'bg-lime-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            New Request
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-4 py-1.5 text-xs sm:text-sm font-bold rounded-full transition-all ${
              activeTab === 'history' ? 'bg-lime-500 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            History
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-8 bg-slate-50/50 space-y-4">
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

        {activeTab === 'new' && (
          <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-sm border border-slate-100 w-full">
            <h3 className="font-bold text-slate-800 text-lg mb-1">Request Time Off</h3>
            <p className="text-slate-500 text-sm mb-6">Send a leave request directly to HR for approval.</p>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Leave Type</label>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500 transition-colors"
                  >
                    <option>Casual Leave</option>
                    <option>Sick Leave</option>
                    <option>Privilege Leave</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Days Required</label>
                  <input
                    type="number"
                    min="1"
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500 transition-colors"
                    placeholder="e.g. 2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Reason</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={4}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500 transition-colors"
                  placeholder="Briefly explain why you need time off..."
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-lime-500 hover:bg-lime-600 disabled:bg-slate-300 text-slate-900 py-3 rounded-full font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-lime-100"
              >
                {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                {submitting ? 'Submitting...' : 'Send Request to HR'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-4">
            {myRequests.length === 0 ? (
              <div className="text-center py-12 text-slate-400 bg-white rounded-3xl border border-slate-100">
                No leave requests found.
              </div>
            ) : (
              myRequests.map((req) => (
                <div
                  key={req._id}
                  className="bg-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center gap-4 w-full"
                >
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                      req.status === 'Approved'
                        ? 'bg-green-100 text-green-600'
                        : req.status === 'Rejected'
                        ? 'bg-red-100 text-red-600'
                        : 'bg-orange-100 text-orange-600'
                    }`}
                  >
                    {req.status === 'Approved' ? (
                      <CheckCircle size={20} />
                    ) : req.status === 'Rejected' ? (
                      <AlertCircle size={20} />
                    ) : (
                      <Clock size={20} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap justify-between gap-2">
                      <h4 className="font-bold text-slate-800 text-sm sm:text-base">
                        {req.type} ({req.days} days)
                      </h4>
                      <span className="text-xs text-slate-400">{req.date}</span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      Start Date: {req.startDate || 'N/A'}
                    </p>
                    <p className="text-sm text-slate-600 mt-1">{req.reason}</p>
                    <p
                      className={`text-xs font-bold mt-2 ${
                        req.status === 'Approved'
                          ? 'text-green-600'
                          : req.status === 'Rejected'
                          ? 'text-red-600'
                          : 'text-orange-500'
                      }`}
                    >
                      Status: {req.status}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// --- 5. MY TEAM PAGE (REAL MONGODB DATA + SEARCH) ---
const MyTeam = ({ currentUserId, department }: { currentUserId: string; department: string }) => {
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchTeam = async () => {
      setLoading(true);
      try {
        const response = await fetchAllEmployees();
        if (response.status === 'success') {
          const colleagues = (response.data || []).filter((u: any) => u._id !== currentUserId);
          setTeamMembers(colleagues);
        }
      } catch (error) {
        console.error('Failed to fetch team:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTeam();
  }, [currentUserId]);

  const filteredTeam = teamMembers.filter((m) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      (m.name || '').toLowerCase().includes(q) ||
      (m.department || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">My Team ({filteredTeam.length})</h2>
          <p className="text-sm text-slate-500">{department || 'Company'} Directory</p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teammates..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-full text-sm focus:outline-none focus:border-lime-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="animate-spin h-8 w-8 text-lime-500" />
        </div>
      ) : filteredTeam.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center text-slate-400 border border-slate-100">
          No team members found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTeam.map((member) => (
            <div
              key={member._id}
              className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 text-center hover:shadow-md transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative inline-block mb-4">
                  <img
                    src={
                      localStorage.getItem(`profile_pic_${member._id}`) ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(member.name || 'User')}&background=random`
                    }
                    alt={member.name}
                    className="w-20 h-20 rounded-full object-cover border-4 border-slate-50 shadow-sm mx-auto"
                  />
                  <div className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full border-2 border-white bg-green-500" />
                </div>
                <h3 className="font-bold text-slate-800 text-base truncate">{member.name}</h3>
                <p className="text-lime-600 font-medium text-xs sm:text-sm mb-4 capitalize">
                  {member.department || 'General'}
                </p>
              </div>

              <a
                href={`mailto:${member.email}`}
                className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 bg-slate-50 hover:bg-lime-50 hover:text-lime-700 py-2.5 px-3 rounded-full border border-slate-100 transition-colors truncate"
                title={`Email ${member.name}`}
              >
                <Mail size={14} className="shrink-0" />
                <span className="truncate">{member.email}</span>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// --- 6. PROFILE PAGE (REAL DATA + AVATAR UPLOAD) ---
const EmployeeProfile = ({
  data,
  onImageChange,
}: {
  data: EmployeeData | null;
  onImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!data) {
    return (
      <div className="p-16 flex justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-lime-500" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-24 bg-gradient-to-r from-lime-50 to-green-50 opacity-70" />
        <div className="relative mt-2 md:mt-0 shrink-0">
          <img
            src={data.image}
            className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-white shadow-xl relative z-10 object-cover"
            alt={data.name}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="absolute bottom-1 right-1 z-20 bg-slate-900 text-white p-2 rounded-full shadow-md hover:bg-lime-500 transition-colors"
            title="Change profile picture"
          >
            <Camera size={16} />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={onImageChange}
            className="hidden"
            accept="image/*"
          />
        </div>
        <div className="flex-1 text-center md:text-left relative z-10 pt-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">{data.name}</h1>
          <p className="text-lime-600 font-medium text-base sm:text-lg mb-4 capitalize">{data.role}</p>
          <div className="flex flex-wrap justify-center md:justify-start gap-2.5 text-slate-600 text-xs sm:text-sm">
            <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
              <Briefcase size={14} className="text-lime-600" /> {data.department}
            </span>
            <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
              <MapPin size={14} className="text-lime-600" /> Active Employee
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100">
        <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2 text-lg">
          <User size={20} className="text-lime-600" /> Employee Record
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <label className="text-xs text-slate-400 uppercase font-bold tracking-wider">Official HR ID</label>
            <p className="font-bold text-slate-800 mt-1 font-mono">{data.employee_id || data.id}</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <label className="text-xs text-slate-400 uppercase font-bold tracking-wider">Email Address</label>
            <p className="font-medium text-slate-800 mt-1 truncate">{data.email}</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <label className="text-xs text-slate-400 uppercase font-bold tracking-wider">Department</label>
            <p className="font-medium text-slate-800 mt-1 capitalize">{data.department}</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
            <label className="text-xs text-slate-400 uppercase font-bold tracking-wider">Leave Balances</label>
            <p className="font-medium text-slate-800 mt-1">
              {data.leaves.casual} Casual • {data.leaves.sick} Sick
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- 7. MAIN DASHBOARD COMPONENT ---
interface EmployeeDashboardProps {
  onLogout: () => void;
}

const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ onLogout }) => {
  const { page } = useParams<{ page?: string }>();
  const navigate = useNavigate();
  const activePage = page || 'dashboard';
  const setActivePage = (nextPage: string) => navigate(`/employee/${nextPage}`);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [employeeData, setEmployeeData] = useState<EmployeeData | null>(null);
  const [rawUser, setRawUser] = useState<any>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'ai',
      text: 'Hi! 👋 I am your Innovix HR Assistant.\n\nI can help you with:\n• Checking leave balances\n• Applying for leave\n• Company policies\n\nHow can I help you today?',
    },
  ]);

  useEffect(() => {
    const loadData = async () => {
      const userId = localStorage.getItem('current_user_id');
      if (userId) {
        try {
          const res = await fetchUserProfile(userId);
          if (res.status === 'success') {
            setRawUser(res.data);
            if (res.data.preferences?.compact_sidebar !== undefined) {
              setIsSidebarCollapsed(Boolean(res.data.preferences.compact_sidebar));
            }
            const generatedAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(res.data.name)}&background=84cc16&color=fff&size=150`;
            const avatarImage = res.data.has_avatar ? getUserAvatarUrl(res.data.id) : generatedAvatar;

            setEmployeeData({
              id: res.data.id,
              employee_id: res.data.employee_id || res.data.id,
              name: res.data.name,
              role: res.data.role,
              department: res.data.department || 'General',
              email: res.data.email,
              image: avatarImage,
              leaves: {
                casual: res.data.casual_leaves_left ?? 0,
                sick: res.data.sick_leaves_left ?? 0,
              },
            });
          }
        } catch (error) {
          console.error('Failed to load user profile:', error);
        }
      }
    };
    loadData();
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && employeeData) {
      const file = e.target.files[0];
      const reader = new FileReader();

      reader.onloadend = () => {
        const base64String = reader.result as string;
        localStorage.setItem(`profile_pic_${employeeData.id}`, base64String);
        setEmployeeData({ ...employeeData, image: base64String });
      };
      reader.readAsDataURL(file);
    }
  };

  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return <EmployeeDashboardOverview employeeData={employeeData} setActivePage={setActivePage} />;
      case 'chat':
        return (
          <AIChatPage
            userId={employeeData?.employee_id || employeeData?.id || 'emp_001'}
            messages={chatMessages}
            setMessages={setChatMessages}
          />
        );
      case 'calendar':
        return <CalendarPage setActivePage={setActivePage} timezone={rawUser?.preferences?.timezone} />;
      case 'employees':
        return (
          <MyTeam
            currentUserId={employeeData?.id || ''}
            department={employeeData?.department || 'Company'}
          />
        );
      case 'notifications':
        return <NotificationsPage employeeData={employeeData} />;
      case 'settings':
        return (
          <SettingsSection
            userData={rawUser}
            onPreferencesSaved={(prefs) => {
              setIsSidebarCollapsed(Boolean(prefs.compact_sidebar));
              setRawUser((prev: any) => (prev ? { ...prev, preferences: prefs } : prev));
            }}
            onLogout={onLogout}
          />
        );
      case 'profile':
        return (
          <ProfileSection
            userData={rawUser}
            onProfileUpdated={(updated) => {
              setRawUser(updated);
              setEmployeeData((prev) =>
                prev
                  ? {
                      ...prev,
                      name: updated.name,
                      email: updated.email,
                      department: updated.department || prev.department,
                    }
                  : prev
              );
            }}
          />
        );
      default:
        return <EmployeeDashboardOverview employeeData={employeeData} setActivePage={setActivePage} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8F9FA] font-sans text-slate-900 relative">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={onLogout}
        role="employee"
        user={employeeData ? { name: employeeData.name, role: employeeData.role, image: employeeData.image } : undefined}
        isCollapsed={isSidebarCollapsed}
        toggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className={`flex-1 min-w-0 p-4 sm:p-6 md:p-8 transition-all duration-300 w-full ml-0 ${isSidebarCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
        <header className="mb-4 sm:mb-6 flex justify-between md:justify-end items-center gap-3 w-full">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="md:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <button
              className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-200 text-slate-500 hover:text-lime-600 transition-all relative"
              onClick={() => setActivePage('notifications')}
              aria-label="Leave & Alerts"
            >
              <BellRing size={20} />
            </button>
            <div className="h-8 w-px bg-slate-200 hidden sm:block" />

            <div className="text-right hidden md:block">
              <p className="text-sm font-bold text-slate-700">{employeeData?.name || 'Loading...'}</p>
              <p className="text-xs text-slate-400 capitalize">{employeeData?.role || '...'}</p>
            </div>
            <img
              src={employeeData?.image || 'https://ui-avatars.com/api/?name=User&background=84cc16&color=fff'}
              className="w-10 h-10 rounded-full border-2 border-white shadow-sm cursor-pointer object-cover bg-slate-200"
              onClick={() => setActivePage('profile')}
              alt="profile"
            />
          </div>
        </header>

        <div className="w-full">{renderContent()}</div>
      </main>
    </div>
  );
};

export default EmployeeDashboard;
