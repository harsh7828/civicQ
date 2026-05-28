import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Navigation } from 'lucide-react';
import { complaintsAPI } from '../../services/api';
import { useGeolocation } from '../../hooks/useGeolocation';
import CiviMap from '../../components/map/CiviMap';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import {
  getStatusLabel, getStatusColor, getIssueTypeLabel,
  getIssueTypeIcon, timeAgo, getSeverityBgColor,
} from '../../utils/formatters';

export default function NearbyIssues() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [radius, setRadius] = useState(2000);
  const { position, loading: geoLoading } = useGeolocation();

  useEffect(() => {
    if (!position) return;
    setLoading(true);
    complaintsAPI
      .getNearby({ lat: position.lat, lng: position.lng, radius })
      .then(({ data }) => {
        setComplaints(data.complaints || []);
      })
      .catch(() => setComplaints([]))
      .finally(() => setLoading(false));
  }, [position, radius]);

  if (geoLoading) return <LoadingSpinner />;

  return (
    <div className="page-container">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="section-title flex items-center gap-2">
              <Navigation size={24} className="text-accent-600" />
              Nearby Issues
            </h1>
            <p className="section-subtitle">
              {complaints.length} issues within {radius >= 1000 ? `${radius / 1000}km` : `${radius}m`} of your location
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Radius:</span>
            {[500, 1000, 2000, 5000].map((r) => (
              <button
                key={r}
                onClick={() => setRadius(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  radius === r
                    ? 'bg-primary-700 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {r >= 1000 ? `${r / 1000}km` : `${r}m`}
              </button>
            ))}
          </div>
        </div>

        {/* Map */}
        <div className="mb-6">
          <CiviMap
            complaints={complaints}
            center={position ? [position.lat, position.lng] : undefined}
            zoom={14}
            onMarkerClick={(c) => setSelectedComplaint(c)}
            selectedPosition={position}
            height="450px"
          />
        </div>

        {/* Selected Complaint Detail */}
        {selectedComplaint && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Link to={`/complaint/${selectedComplaint._id}`}>
              <div className="card mb-6">
                <div className="flex gap-4">
                  {selectedComplaint.media?.beforeImages?.[0]?.url && (
                    <img
                      src={selectedComplaint.media.beforeImages[0].url}
                      alt={selectedComplaint.title}
                      className="w-24 h-24 rounded-lg object-cover border border-surface-border"
                    />
                  )}
                  <div className="flex-1">
                    <h3 className="font-display font-semibold text-gray-900 mb-1">{selectedComplaint.title}</h3>
                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{selectedComplaint.description}</p>
                    <div className="flex flex-wrap gap-2">
                      <span className={`badge ${getStatusColor(selectedComplaint.status)}`}>
                        {getStatusLabel(selectedComplaint.status)}
                      </span>
                      <span className="badge bg-gray-100 text-gray-600">
                        {getIssueTypeIcon(selectedComplaint.issueType)} {getIssueTypeLabel(selectedComplaint.issueType)}
                      </span>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: getSeverityBgColor(selectedComplaint.severity) + '15',
                          color: getSeverityBgColor(selectedComplaint.severity),
                        }}
                      >
                        Severity: {selectedComplaint.severity}/10
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        )}

        {/* List */}
        {loading ? (
          <LoadingSpinner />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No issues nearby"
            description="There are no reported issues in your area. That's great news!"
            icon={MapPin}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {complaints.map((complaint, i) => (
              <motion.div
                key={complaint._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <Link to={`/complaint/${complaint._id}`}>
                  <div className="card">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-medium text-gray-900 text-sm truncate flex-1">{complaint.title}</h3>
                      <span className={`badge ml-2 ${getStatusColor(complaint.status)}`}>
                        {getStatusLabel(complaint.status)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mb-2">{complaint.location?.address}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>{getIssueTypeIcon(complaint.issueType)} {getIssueTypeLabel(complaint.issueType)}</span>
                      <span>•</span>
                      <span>{timeAgo(complaint.createdAt)}</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
