import { useState, useEffect } from 'react';
import axios from 'axios';
import Layout from './Layout';
import { Mail, Phone, MapPin, Briefcase, Camera } from 'lucide-react';

export default function EngineerProfile() {
  const [profile, setProfile] = useState(null);
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [loading, setLoading] = useState(true);
  const [savingAvatar, setSavingAvatar] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API_URL}/engineer/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data) {
          setProfile(res.data);
          // Load avatar from backend (source of truth)
          if (res.data.avatar_url) {
            setAvatar(res.data.avatar_url);
            localStorage.setItem('avatar', res.data.avatar_url);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [token]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      alert('Profile picture must be smaller than 500KB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result;
      setSavingAvatar(true);
      setAvatar(dataUrl);
      try {
        // Save to backend
        await axios.put(
          `${API_URL}/auth/me/avatar`,
          { avatar_url: dataUrl },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        localStorage.setItem('avatar', dataUrl);
        window.dispatchEvent(new Event('storage'));
      } catch (err) {
        alert('Failed to save picture. Try again.');
        console.error(err);
      } finally {
        setSavingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <Layout role="engineer">
        <p className="text-gray-500">Loading profile...</p>
      </Layout>
    );
  }

  return (
    <Layout role="engineer">
      <div className="mb-4 md:mb-6">
        <h1 className="text-xl md:text-3xl font-bold text-gray-900 dark:text-white">My Profile</h1>
        <p className="text-gray-500 dark:text-gray-400 text-xs md:text-sm mt-1">Your account and work details.</p>
      </div>

      <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm">
        {/* Avatar with Upload */}
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
          <div className="relative">
            {avatar ? (
              <img
                src={avatar}
                alt="Profile"
                className="w-20 h-20 rounded-full object-cover shadow-lg border-2 border-blue-500"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                E
              </div>
            )}
            <label
              htmlFor="avatar-upload"
              className="absolute bottom-0 right-0 w-7 h-7 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
            >
              <Camera size={14} className="text-gray-700 dark:text-gray-300" />
              <input
                id="avatar-upload"
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{profile?.name || 'Field Engineer'}</h2>
            <p className="text-sm text-gray-500 capitalize">{profile?.specialty || 'NOC Engineer'}</p>
            {savingAvatar && <p className="text-xs text-blue-500 mt-1">Saving...</p>}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Mail size={16} className="text-gray-400" />
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold">Email</p>
              <p className="text-sm text-gray-900 dark:text-white">{profile?.email || 'Not set'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Phone size={16} className="text-gray-400" />
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold">Phone</p>
              <p className="text-sm text-gray-900 dark:text-white">{profile?.primary_phone || 'Not set'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <MapPin size={16} className="text-gray-400" />
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold">Region</p>
              <p className="text-sm text-gray-900 dark:text-white">{profile?.region || 'Not set'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Briefcase size={16} className="text-gray-400" />
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold">Status</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                {profile?.status?.toUpperCase() || 'ACTIVE'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}