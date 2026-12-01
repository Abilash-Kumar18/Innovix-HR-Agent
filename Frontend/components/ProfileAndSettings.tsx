import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Mail,
  Briefcase,
  Phone,
  MapPin,
  Home,
  HeartHandshake,
  Camera,
  Trash2,
  Pencil,
  Save,
  X,
  ShieldCheck,
  Building2,
  Lock,
  Bell,
  Globe,
  LogOut,
  Loader2,
  CheckCircle,
} from 'lucide-react';
import {
  updateUserProfile,
  clearUserProfileDetails,
  sendPasswordResetOtp,
  verifyPasswordResetOtp,
  updateUserPreferences,
  uploadUserAvatar,
  deleteUserAvatar,
  getUserAvatarUrl,
} from '../services/api';

interface ProfileSectionProps {
  userData: any;
  isHR?: boolean;
  onProfileUpdated: (updated: any) => void;
  extraStats?: React.ReactNode;
}

export const ProfileSection: React.FC<ProfileSectionProps> = ({
  userData,
  isHR = false,
  onProfileUpdated,
  extraStats,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [avatarUrl, setAvatarUrl] = useState<string>('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    department: '',
    phone_number: '',
    location: '',
    home_address: '',
    emergency_contact: '',
    bio: '',
  });

  const getFallbackAvatar = (name: string) =>
    `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=84cc16&color=fff&size=150`;

  useEffect(() => {
    if (!userData) return;
    const uid = userData.id || userData._id;
    setAvatarUrl(
      userData.has_avatar && uid
        ? getUserAvatarUrl(uid, Date.now())
        : getFallbackAvatar(userData.name)
    );
    setForm({
      name: userData.name || '',
      email: userData.email || '',
      department: userData.department || 'General',
      phone_number: userData.phone_number || '',
      location: userData.location || 'Remote',
      home_address: userData.home_address || '',
      emergency_contact: userData.emergency_contact || '',
      bio: userData.bio || '',
    });
    setErrors({});
  }, [userData]);

  if (!userData) {
    return (
      <div className="p-16 flex justify-center">
        <Loader2 className="animate-spin h-8 w-8 text-lime-500" />
      </div>
    );
  }

  const userId = userData.id || userData._id;

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setFeedback({ type: 'error', text: 'Please select a valid image (JPEG, PNG, WEBP, or GIF).' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Profile image must be 5 MB or smaller.' });
      return;
    }

    setUploadingPhoto(true);
    setFeedback(null);
    try {
      await uploadUserAvatar(userId, file);
      setAvatarUrl(getUserAvatarUrl(userId, Date.now()));
      onProfileUpdated({ ...userData, has_avatar: true });
      setFeedback({ type: 'success', text: 'Profile photo saved to MongoDB.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to upload profile photo.',
      });
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    if (!userId) return;
    setUploadingPhoto(true);
    setFeedback(null);
    try {
      await deleteUserAvatar(userId);
      setAvatarUrl(getFallbackAvatar(userData.name));
      onProfileUpdated({ ...userData, has_avatar: false });
      setFeedback({ type: 'success', text: 'Profile photo removed from MongoDB.' });
    } catch {
      setFeedback({ type: 'error', text: 'Failed to remove profile photo.' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const validateProfileForm = () => {
    const newErrors: Record<string, string> = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedDept = form.department.trim();
    const trimmedPhone = form.phone_number.trim();
    const trimmedEmergency = form.emergency_contact.trim();

    if (trimmedName.length < 2) {
      newErrors.name = 'Full name must be at least 2 characters.';
    } else if (/^\d+$/.test(trimmedName)) {
      newErrors.name = 'Full name cannot be numbers only.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (trimmedDept.length < 2) {
      newErrors.department = 'Department must be at least 2 characters.';
    }

    if (trimmedPhone) {
      const digits = trimmedPhone.replace(/\D/g, '');
      if (!/^[+\d\s()-]+$/.test(trimmedPhone) || digits.length < 7 || digits.length > 15) {
        newErrors.phone_number = 'Enter a valid phone number (7–15 digits).';
      }
    }

    if (trimmedEmergency && trimmedEmergency.length < 5) {
      newErrors.emergency_contact = 'Emergency contact must be at least 5 characters.';
    }

    if (form.bio.length > 300) {
      newErrors.bio = 'Bio must be 300 characters or less.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!validateProfileForm()) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await updateUserProfile(userId, form);
      if (res.status === 'success') {
        onProfileUpdated(res.data);
        setIsEditing(false);
        setFeedback({ type: 'success', text: 'Profile saved to database.' });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to update profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClearDetails = async () => {
    if (!userId) return;
    setClearing(true);
    setFeedback(null);
    try {
      const res = await clearUserProfileDetails(userId);
      if (res.status === 'success') {
        onProfileUpdated(res.data);
        setIsEditing(false);
        setFeedback({ type: 'success', text: 'Optional contact details cleared from database.' });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to clear profile details.',
      });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">My Profile</h2>
          <p className="text-sm text-slate-500">Manage your personal details, contact info, and HR record.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-full text-sm font-bold hover:bg-slate-800 transition-colors"
            >
              <Pencil size={15} /> Edit Profile
            </button>
          ) : (
            <button
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-2 bg-slate-100 text-slate-700 px-5 py-2.5 rounded-full text-sm font-bold hover:bg-slate-200 transition-colors"
            >
              <X size={15} /> Cancel
            </button>
          )}
          <button
            onClick={handleClearDetails}
            disabled={clearing}
            className="inline-flex items-center gap-2 bg-white border border-red-200 text-red-600 px-4 py-2.5 rounded-full text-sm font-bold hover:bg-red-50 transition-colors disabled:opacity-50"
            title="Clear optional phone, address, emergency contact, and bio"
          >
            <Trash2 size={15} /> {clearing ? 'Clearing...' : 'Clear Details'}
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

      {/* Hero Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center md:items-start gap-6 sm:gap-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-lime-50 rounded-full -mr-24 -mt-24 opacity-60 pointer-events-none" />
        <div className="relative shrink-0">
          <img
            src={avatarUrl}
            onError={() => setAvatarUrl(getFallbackAvatar(userData.name))}
            className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-white shadow-xl relative z-10 object-cover"
            alt={userData.name}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingPhoto}
            className="absolute bottom-1 right-1 z-20 bg-slate-900 text-white p-2 rounded-full shadow-md hover:bg-lime-500 transition-colors disabled:opacity-50"
            title="Upload profile photo"
          >
            {uploadingPhoto ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            className="hidden"
            accept="image/jpeg,image/png,image/webp,image/gif"
          />
        </div>

        <div className="flex-1 text-center md:text-left relative z-10 pt-1">
          <div className="inline-flex items-center gap-1.5 bg-lime-100 text-lime-800 text-xs font-bold px-3 py-1 rounded-full mb-2">
            <ShieldCheck size={14} /> {isHR ? 'HR Admin Clearance' : 'Active Employee'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">{userData.name}</h1>
          <p className="text-lime-600 font-medium text-base sm:text-lg mb-3 capitalize">
            {userData.role} • {userData.department || 'General'}
          </p>
          {userData.bio && (
            <p className="text-sm text-slate-600 max-w-2xl mb-4">{userData.bio}</p>
          )}
          <div className="flex flex-wrap justify-center md:justify-start gap-2.5 text-slate-500 text-xs sm:text-sm">
            <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
              <Mail size={14} className="text-lime-600" /> {userData.email}
            </span>
            <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
              <MapPin size={14} className="text-lime-600" /> {userData.location || 'Remote'}
            </span>
            {userData.employee_id && (
              <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100 font-mono">
                <User size={14} className="text-lime-600" /> {userData.employee_id}
              </span>
            )}
            <button
              onClick={handleRemovePhoto}
              className="text-xs font-bold text-slate-400 hover:text-red-500 px-2 py-1"
            >
              Reset Photo
            </button>
          </div>
        </div>
      </div>

      {/* Edit Form OR Read View */}
      {isEditing ? (
        <form onSubmit={handleSaveProfile} noValidate className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-5">
          <h3 className="font-bold text-slate-800 text-lg">Update Profile Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${errors.name ? 'border-red-400' : 'border-slate-200'}`}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${errors.email ? 'border-red-400' : 'border-slate-200'}`}
              />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Department *</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${errors.department ? 'border-red-400' : 'border-slate-200'}`}
              />
              {errors.department && <p className="text-xs text-red-500 mt-1">{errors.department}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Phone Number</label>
              <input
                type="text"
                placeholder="+91 98765 43210"
                value={form.phone_number}
                onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${errors.phone_number ? 'border-red-400' : 'border-slate-200'}`}
              />
              {errors.phone_number && <p className="text-xs text-red-500 mt-1">{errors.phone_number}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Work Location</label>
              <input
                type="text"
                placeholder="Chennai / Remote"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Emergency Contact</label>
              <input
                type="text"
                placeholder="Name & Phone Number"
                value={form.emergency_contact}
                onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })}
                className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${errors.emergency_contact ? 'border-red-400' : 'border-slate-200'}`}
              />
              {errors.emergency_contact && <p className="text-xs text-red-500 mt-1">{errors.emergency_contact}</p>}
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Home Address</label>
            <input
              type="text"
              placeholder="Street, City, State, ZIP"
              value={form.home_address}
              onChange={(e) => setForm({ ...form, home_address: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500"
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-slate-500 uppercase">Bio / About</label>
              <span className="text-[11px] text-slate-400">{form.bio.length}/300</span>
            </div>
            <textarea
              rows={3}
              placeholder="Brief role summary or bio..."
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className={`w-full px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm outline-none focus:border-lime-500 ${errors.bio ? 'border-red-400' : 'border-slate-200'}`}
            />
            {errors.bio && <p className="text-xs text-red-500 mt-1">{errors.bio}</p>}
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-5 py-2.5 rounded-full bg-slate-100 text-slate-700 text-sm font-bold hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-lime-500 text-slate-900 text-sm font-bold hover:bg-lime-600 disabled:opacity-50"
            >
              <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-4">
            <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <User size={20} className="text-lime-600" /> Personal & Contact Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-xs font-bold uppercase text-slate-400 block">Official HR ID</span>
                <span className="font-bold text-slate-800 font-mono mt-1 block">{userData.employee_id || userId}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-xs font-bold uppercase text-slate-400 block">Organization</span>
                <span className="font-bold text-slate-800 mt-1 flex items-center gap-1.5">
                  <Building2 size={14} className="text-lime-600" /> Innvoix Systems
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-xs font-bold uppercase text-slate-400 block">Phone Number</span>
                <span className="font-medium text-slate-800 mt-1 flex items-center gap-1.5">
                  <Phone size={14} className="text-lime-600" /> {userData.phone_number || 'Not set'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-xs font-bold uppercase text-slate-400 block">Emergency Contact</span>
                <span className="font-medium text-slate-800 mt-1 flex items-center gap-1.5">
                  <HeartHandshake size={14} className="text-lime-600" /> {userData.emergency_contact || 'Not set'}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 sm:col-span-2">
                <span className="text-xs font-bold uppercase text-slate-400 block">Home Address</span>
                <span className="font-medium text-slate-800 mt-1 flex items-center gap-1.5">
                  <Home size={14} className="text-lime-600 shrink-0" /> {userData.home_address || 'Not set'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-5">
            <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <Briefcase size={20} className="text-lime-600" /> Leave Balance & Status
            </h3>
            <div className="grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-lime-50/70 border border-lime-100 text-center">
                <span className="text-2xl font-bold text-slate-800 block">{userData.casual_leaves_left ?? 0}</span>
                <span className="text-xs text-slate-500">Casual Leaves Left</span>
              </div>
              <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-100 text-center">
                <span className="text-2xl font-bold text-slate-800 block">{userData.sick_leaves_left ?? 0}</span>
                <span className="text-xs text-slate-500">Sick Leaves Left</span>
              </div>
            </div>
            {extraStats}
          </div>
        </div>
      )}
    </div>
  );
};

interface SettingsSectionProps {
  userData: any;
  onPreferencesSaved?: (prefs: any) => void;
  onLogout: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  userData,
  onPreferencesSaved,
  onLogout,
}) => {
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [prefs, setPrefs] = useState({
    email_notifications: true,
    leave_alerts: true,
    policy_alerts: true,
    timezone: 'Asia/Kolkata',
    language: 'English',
    compact_sidebar: false,
  });

  useEffect(() => {
    if (userData?.preferences) {
      setPrefs({
        email_notifications: userData.preferences.email_notifications ?? true,
        leave_alerts: userData.preferences.leave_alerts ?? true,
        policy_alerts: userData.preferences.policy_alerts ?? true,
        timezone: userData.preferences.timezone || 'Asia/Kolkata',
        language: userData.preferences.language || 'English',
        compact_sidebar: userData.preferences.compact_sidebar ?? false,
      });
    }
  }, [userData]);

  const userId = userData?.id || userData?._id;

  const handleSendOtp = async () => {
    if (!userId) return;
    setSendingOtp(true);
    setFeedback(null);
    try {
      const res = await sendPasswordResetOtp(userId);
      setOtpStep('verify');
      setFeedback({ type: 'success', text: res.message || `6-digit OTP sent to ${userData?.email}.` });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to send OTP email.',
      });
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!userId) return;
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid 6-digit numeric OTP.' });
      return;
    }
    if (newPassword.trim().length < 4) {
      setFeedback({ type: 'error', text: 'New password must be at least 4 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await verifyPasswordResetOtp(userId, otpCode.trim(), newPassword.trim());
      setFeedback({ type: 'success', text: res.message || 'Password reset successfully via OTP.' });
      setOtpCode('');
      setNewPassword('');
      setConfirmPassword('');
      setOtpStep('request');
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to verify OTP.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePrefs = async () => {
    if (!userId) return;
    setSavingPrefs(true);
    setFeedback(null);
    try {
      const res = await updateUserPreferences(userId, prefs);
      const savedPrefs = res.data || prefs;
      localStorage.setItem('app_timezone', savedPrefs.timezone);
      document.documentElement.lang = savedPrefs.language.startsWith('English') ? 'en' : 'en';
      onPreferencesSaved?.(savedPrefs);
      setFeedback({ type: 'success', text: 'Preferences saved and applied.' });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.detail || 'Failed to save preferences.',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const formattedLocalTime = (() => {
    try {
      return new Date().toLocaleTimeString([], {
        timeZone: prefs.timezone,
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  })();

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Settings</h2>
        <p className="text-sm text-slate-500">Manage OTP password reset, notification alerts, and workspace preferences.</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Security (OTP Flow) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-4">
          <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <Lock size={20} className="text-lime-600" /> Reset Password via Email OTP
          </h3>
          <p className="text-xs text-slate-500">
            We will send a 6-digit verification code to{' '}
            <span className="font-bold text-slate-700">{userData?.email || 'your email'}</span>.
          </p>

          {otpStep === 'request' ? (
            <div className="pt-2 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-600">
                Click below to receive a one-time verification code (valid for 10 minutes) in your inbox.
              </div>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp || !userData?.email}
                className="w-full py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50"
              >
                {sendingOtp ? 'Sending OTP...' : 'Send 6-Digit OTP to Email'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerifyOtpSubmit} noValidate className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">6-Digit OTP *</label>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={sendingOtp}
                    className="text-xs font-bold text-lime-700 hover:underline disabled:opacity-50"
                  >
                    {sendingOtp ? 'Resending...' : 'Resend OTP'}
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  required
                  placeholder="Enter 6-digit code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm tracking-widest font-mono outline-none focus:border-lime-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">New Password *</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500"
                />
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setOtpStep('request')}
                  className="px-4 py-2.5 rounded-full bg-slate-100 text-slate-700 text-sm font-bold hover:bg-slate-200"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="flex-1 py-2.5 rounded-full bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingPassword ? 'Verifying...' : 'Verify OTP & Reset Password'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Notification & Display Preferences */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-5">
          <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <Bell size={20} className="text-lime-600" /> Notifications & Workspace
          </h3>

          <div className="space-y-3">
            {[
              { key: 'email_notifications', label: 'Email Notifications', desc: 'Receive HR updates and approvals via email' },
              { key: 'leave_alerts', label: 'Leave & Ticket Alerts', desc: 'Show pending notification badge in top bar' },
              { key: 'policy_alerts', label: 'Policy Update Alerts', desc: 'Get notified when new HR policies are published' },
              { key: 'compact_sidebar', label: 'Compact Sidebar Default', desc: 'Collapse navigation sidebar automatically' },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-100 cursor-pointer"
              >
                <div>
                  <span className="text-sm font-bold text-slate-800 block">{item.label}</span>
                  <span className="text-xs text-slate-500">{item.desc}</span>
                </div>
                <input
                  type="checkbox"
                  checked={(prefs as any)[item.key]}
                  onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-lime-600"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
                <Globe size={12} /> Timezone
              </label>
              <select
                value={prefs.timezone}
                onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500"
              >
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Language</label>
              <select
                value={prefs.language}
                onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:border-lime-500"
              >
                <option value="English">English (US)</option>
                <option value="English (UK)">English (UK)</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleSavePrefs}
            disabled={savingPrefs}
            className="w-full py-2.5 rounded-full bg-lime-500 text-slate-900 text-sm font-bold hover:bg-lime-600 disabled:opacity-50"
          >
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </div>

      {/* Session & System Info */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-full bg-green-100 text-green-700">
            <CheckCircle size={20} />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 text-sm">Active Session • {userData?.email || 'Authenticated'}</h4>
            <p className="text-xs text-slate-500 capitalize">
              Role: {userData?.role || 'User'} • HR ID: {userData?.employee_id || userId || 'N/A'} • {prefs.timezone} ({formattedLocalTime})
            </p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-red-50 text-red-600 text-sm font-bold hover:bg-red-100 transition-colors"
        >
          <LogOut size={16} /> Sign Out
        </button>
      </div>
    </div>
  );
};
