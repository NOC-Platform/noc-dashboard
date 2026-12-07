import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  X, Clock, MapPin, User, Phone, Mail, CheckCircle, AlertTriangle,
  Camera, Package, MessageSquare, Activity, Shield
} from 'lucide-react';

export default function TicketDetailModal({ ticketId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('details');
  const [photoModal, setPhotoModal] = useState(null);

  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API_URL}/tickets/${ticketId}/full`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(res.data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load ticket');
      } finally {
        setLoading(false);
      }
    };
    if (ticketId) fetchData();
  }, [ticketId]);

  const getSeverityColor = (severity) => {
    switch (severity?.toUpperCase()) {
      case 'DISASTER': return 'bg-red-500/20 text-red-500 border-red-500/50';
      case 'HIGH': return 'bg-orange-500/20 text-orange-500 border-orange-500/50';
      case 'AVERAGE': return 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
    }
  };

  const formatDateTime = (iso) => {
    if (!iso) return 'N/A';
    return new Date(iso).toLocaleString();
  };

  const formatTimeAgo = (iso) => {
    if (!iso) return '';
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col border border-gray-200 dark:border-gray-700">
        {/* HEADER */}
        <div className="flex justify-between items-start p-5 border-b border-gray-200 dark:border-gray-700 shrink-0">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white truncate">
              {loading ? 'Loading...' : data?.ticket?.title || 'Ticket Details'}
            </h2>
            {data?.ticket && (
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className={`px-2 py-0.5 rounded text-xs font-bold border uppercase ${getSeverityColor(data.ticket.severity)}`}>
                  {data.ticket.severity}
                </span>
                <span className="px-2 py-0.5 rounded text-xs font-bold uppercase bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                  {data.ticket.status.replace('_', ' ')}
                </span>
                {data.ticket.sla_breached && !data.ticket.sla_cleared && (
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-red-900 text-red-200 border border-red-700">
                    SLA BREACHED
                  </span>
                )}
                {data.ticket.sla_cleared && (
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-green-900 text-green-200 border border-green-700">
                    SLA CLEARED
                  </span>
                )}
                {data.ticket.is_escalated && (
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-orange-900 text-orange-200 border border-orange-700">
                    ESCALATED
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            onClick={onClose}
            className="ml-4 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-gray-900 dark:hover:text-white shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* CONTENT */}
        {loading ? (
          <div className="p-12 text-center">
            <p className="text-gray-500">Loading ticket details...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <AlertTriangle size={40} className="mx-auto mb-3 text-red-500" />
            <p className="text-red-500 font-medium">{error}</p>
          </div>
        ) : (
          <>
            {/* TABS */}
            <div className="flex border-b border-gray-200 dark:border-gray-700 px-5 shrink-0 overflow-x-auto">
              {[
                { id: 'details', label: 'Details', icon: <Activity size={16} /> },
                { id: 'resolution', label: 'Resolution & Photos', icon: <Camera size={16} /> },
                { id: 'history', label: 'History', icon: <MessageSquare size={16} /> },
                { id: 'audit', label: 'Audit Trail', icon: <Shield size={16} /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 font-medium text-sm border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB CONTENT */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* ═══ TAB: DETAILS ═══ */}
              {activeTab === 'details' && (
                <div className="space-y-6">
                  {/* Meta grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <p className="text-xs text-gray-500 mb-1">Region</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1">
                        <MapPin size={12} /> {data.ticket.region || 'N/A'}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <p className="text-xs text-gray-500 mb-1">SLA Deadline</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-1">
                        <Clock size={12} /> {formatDateTime(data.ticket.sla_deadline)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <p className="text-xs text-gray-500 mb-1">Created</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {formatDateTime(data.ticket.created_at)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <p className="text-xs text-gray-500 mb-1">Resolved</p>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {formatDateTime(data.ticket.resolved_at)}
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2">Description</h3>
                    <pre className="p-4 rounded-lg bg-gray-50 dark:bg-gray-900 text-sm font-mono text-gray-700 dark:text-gray-300 whitespace-pre-wrap border border-gray-200 dark:border-gray-700">
                      {data.ticket.description || 'No description'}
                    </pre>
                  </div>

                  {/* Assigned engineer */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2">Assigned Engineer</h3>
                    {data.technician ? (
                      <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold shrink-0">
                            {data.technician.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-gray-900 dark:text-white">{data.technician.name}</p>
                            <p className="text-xs text-gray-500 capitalize">{data.technician.specialty} · {data.technician.region}</p>
                            <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-600 dark:text-gray-400">
                              <span className="flex items-center gap-1"><Mail size={12} /> {data.technician.email}</span>
                              <span className="flex items-center gap-1"><Phone size={12} /> {data.technician.primary_phone}</span>
                            </div>
                            <span className={`inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              data.technician.status === 'available'
                                ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                            }`}>
                              {data.technician.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 italic p-4 rounded-lg bg-gray-50 dark:bg-gray-900">Not assigned</p>
                    )}
                  </div>
                </div>
              )}

              {/* ═══ TAB: RESOLUTION & PHOTOS ═══ */}
              {activeTab === 'resolution' && (
                <div className="space-y-6">
                  {/* Photos */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Camera size={16} /> Work Photos
                      </h3>
                      <span className="text-xs text-gray-500">
                        {data.ticket.resolution_photos.length} photo{data.ticket.resolution_photos.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    {data.ticket.resolution_photos.length === 0 ? (
                      <p className="text-sm text-gray-500 italic p-4 rounded-lg bg-gray-50 dark:bg-gray-900">
                        No photos uploaded yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {data.ticket.resolution_photos.map((photo, idx) => (
                          <button
                            key={idx}
                            onClick={() => setPhotoModal(photo)}
                            className="aspect-square rounded-lg overflow-hidden border-2 border-gray-200 dark:border-gray-600 hover:border-blue-500 transition"
                          >
                            <img
                              src={photo}
                              alt={`Work photo ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Materials */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
                      <Package size={16} /> Materials Used
                    </h3>
                    {data.ticket.materials_used.length === 0 ? (
                      <p className="text-sm text-gray-500 italic p-4 rounded-lg bg-gray-50 dark:bg-gray-900">
                        No materials recorded.
                      </p>
                    ) : (
                      <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-50 dark:bg-gray-900 text-xs uppercase text-gray-500">
                            <tr>
                              <th className="px-4 py-2 text-left">Material</th>
                              <th className="px-4 py-2 text-right">Quantity</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {data.ticket.materials_used.map((m, idx) => (
                              <tr key={idx}>
                                <td className="px-4 py-2 text-gray-900 dark:text-white">{m.name}</td>
                                <td className="px-4 py-2 text-right font-bold text-gray-900 dark:text-white">{m.quantity}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Latest resolution comment */}
                  {data.comments.length > 0 && (
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
                        <CheckCircle size={16} /> Resolution Comment
                      </h3>
                      <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {data.comments[data.comments.length - 1].comment}
                        </p>
                        <p className="text-xs text-gray-500 mt-2">
                          — {data.comments[data.comments.length - 1].author_name}, {formatDateTime(data.comments[data.comments.length - 1].created_at)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ═══ TAB: HISTORY (comments) ═══ */}
              {activeTab === 'history' && (
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <MessageSquare size={16} /> All Comments ({data.comments.length})
                  </h3>
                  {data.comments.length === 0 ? (
                    <p className="text-sm text-gray-500 italic p-4 rounded-lg bg-gray-50 dark:bg-gray-900">
                      No comments yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.comments.map((c) => (
                        <div key={c.id} className="p-4 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
                          <div className="flex justify-between items-start mb-2">
                            <p className="font-bold text-sm text-gray-900 dark:text-white">{c.author_name}</p>
                            <span className="text-xs text-gray-500">{formatTimeAgo(c.created_at)}</span>
                          </div>
                          <p className="text-sm text-gray-700 dark:text-gray-300">{c.comment}</p>
                          <p className="text-[10px] text-gray-500 mt-2">{formatDateTime(c.created_at)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ═══ TAB: AUDIT TRAIL ═══ */}
              {activeTab === 'audit' && (
                <div>
                  <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <Shield size={16} /> Audit Trail ({data.audit_trail.length} actions)
                  </h3>
                  {data.audit_trail.length === 0 ? (
                    <p className="text-sm text-gray-500 italic p-4 rounded-lg bg-gray-50 dark:bg-gray-900">
                      No audit entries for this ticket yet.
                    </p>
                  ) : (
                    <div className="relative border-l border-gray-200 dark:border-gray-700 ml-3 space-y-4">
                      {data.audit_trail.map((a) => (
                        <div key={a.id} className="ml-6 relative">
                          <span className="absolute -left-[31px] top-1 w-3 h-3 bg-blue-500 rounded-full ring-4 ring-white dark:ring-gray-800"></span>
                          <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <p className="text-sm font-bold text-gray-900 dark:text-white">
                                  {a.action.replace(/_/g, ' ')}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {a.user_name} ({a.user_role})
                                </p>
                              </div>
                              <span className="text-xs text-gray-500 whitespace-nowrap">{formatTimeAgo(a.timestamp)}</span>
                            </div>
                            {a.metadata && Object.keys(a.metadata).length > 0 && (
                              <pre className="text-[10px] mt-2 p-2 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 overflow-x-auto">
                                {JSON.stringify(a.metadata, null, 1)}
                              </pre>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* SLA Clears */}
                  {data.sla_clears.length > 0 && (
                    <div className="mt-6">
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3">SLA Clears</h3>
                      <div className="space-y-2">
                        {data.sla_clears.map((sc, idx) => (
                          <div key={idx} className="p-3 rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
                            <p className="text-sm font-bold text-gray-900 dark:text-white">Reason: {sc.reason}</p>
                            <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{sc.comment}</p>
                            <p className="text-xs text-gray-500 mt-2">Cleared by {sc.cleared_by} · {formatDateTime(sc.cleared_at)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* FOOTER */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-medium text-sm"
          >
            Close
          </button>
        </div>
      </div>

      {/* FULL-SIZE PHOTO VIEWER */}
      {photoModal && (
        <div
          className="fixed inset-0 bg-black z-[200] flex items-center justify-center p-4"
          onClick={() => setPhotoModal(null)}
        >
          <button
            onClick={() => setPhotoModal(null)}
            className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white"
          >
            <X size={24} />
          </button>
          <img src={photoModal} alt="Full size" className="max-w-full max-h-full object-contain" />
        </div>
      )}
    </div>
  );
}