import { useState, useEffect } from 'react';
import axios from 'axios';
import DispatcherLayout from '../../layouts/DispatcherLayout';
import { Mail, Phone, User as UserIcon, Camera } from 'lucide-react';

export default function DispatcherProfile() {
  const [profile, setProfile] = useState(null);
  const [avatar, setAvatar] = useState(() => localStorage.getItem('avatar'));
  const [loading, setLoading] = useState(true);
  const [savingAvatar, setSavingAvatar] = useState(false);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProfile(res.data);
        if (res.data.avatar_url) {
          setAvatar(res.data.avatar_url);
          localStorage.setItem('avatar', res.data.avatar_url);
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
      alert('Picture must be smaller than 500KB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result;
      setSavingAvatar(true);
      setAvatar(dataUrl);
      try {
        await axios.put(
          `${API_URL}/auth/me/avatar`,
          { avatar_url: dataUrl },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        localStorage.setItem('avatar', dataUrl);
        window.dispatchEvent(new Event('storage'));
      } catch (err) {
        alert('Failed to save picture.');
      } finally {
        setSavingAvatar(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) return <DispatcherLayout><p className="text-gray-500">Loading profile...</p></DispatcherLayout>;

  return (
    <DispatcherLayout>
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">My Profile</h1>
        <p className="text-gray-500 dark:text-gray-400">Your dispatcher account details.</p>
      </div>

      <div className="p-6 rounded-xl border bg-white border-gray-200 dark:bg-gray-800 dark:border-gray-700 shadow-sm max-w-2xl">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-200 dark:border-gray-700">
          <div className="relative">
            {avatar ? (
              <img src={avatar} alt="Profile" className="w-20 h-20 rounded-full object-cover shadow-lg border-2 border-blue-500" />
            ) : (
              <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-2xl shadow-lg">D</div>
            )}
            <label htmlFor="avatar-upload" className="absolute bottom-0 right-0 w-7 h-7 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600">
              <Camera size={14} className="text-gray-700 dark:text-gray-300" />
              <input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{profile?.full_name || 'Dispatcher'}</h2>
            <p className="text-sm text-gray-500 capitalize">Dispatcher</p>
            {savingAvatar && <p className="text-xs text-blue-500 mt-1">Saving...</p>}
          </div>
        </div>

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
              <p className="text-sm text-gray-900 dark:text-white">{profile?.phone || 'Not set'}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <UserIcon size={16} className="text-gray-400" />
            <div>
              <p className="text-[10px] text-gray-500 uppercase font-bold">Role</p>
              <p className="text-sm text-gray-900 dark:text-white capitalize">{profile?.role || 'Dispatcher'}</p>
            </div>
          </div>
        </div>
      </div>
    </DispatcherLayout>
  );
}