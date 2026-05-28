import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Medal, Users, Building2, TrendingUp, TrendingDown, Minus, Filter } from 'lucide-react';
import { gamificationAPI } from '../../services/api';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { BHOPAL_WARDS } from '../../utils/constants';

const RANK_MEDALS = {
  1: { emoji: '🥇', color: '#FFD700' },
  2: { emoji: '🥈', color: '#A8A8A8' },
  3: { emoji: '🥉', color: '#CD7F32' },
};

function ImpactBadge({ score }) {
  if (score >= 1000) return <span className="badge bg-amber-50 text-amber-700 text-[10px]">👑 Legend</span>;
  if (score >= 500) return <span className="badge bg-orange-50 text-orange-600 text-[10px]">🏅 Champion</span>;
  if (score >= 200) return <span className="badge bg-blue-50 text-blue-600 text-[10px]">⭐ Contributor</span>;
  return <span className="badge bg-green-50 text-green-600 text-[10px]">🌱 Starter</span>;
}

export default function Leaderboard() {
  const [tab, setTab] = useState('citizens');
  const [citizens, setCitizens] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wardFilter, setWardFilter] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      gamificationAPI.getCitizenLeaderboard({ ward: wardFilter, limit: 20 }),
      gamificationAPI.getDepartmentLeaderboard(),
    ])
      .then(([citizenRes, deptRes]) => {
        setCitizens(citizenRes.data.leaders || []);
        setDepartments(deptRes.data.departments || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [wardFilter]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="page-container max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {/* Header */}
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 12 }}
            className="inline-flex items-center gap-2 bg-accent-50 border border-accent-200 rounded-full px-4 py-1.5 text-accent-700 text-sm font-medium mb-4"
          >
            <Trophy size={14} />
            Public Leaderboard — No Login Required
          </motion.div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-gray-900 mb-2">
            Civic Leaderboard
          </h1>
          <p className="text-gray-500 max-w-lg mx-auto">
            Celebrating top contributors and tracking department performance across Bhopal.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 justify-center">
          {[
            { value: 'citizens', label: '👤 Top Citizens', icon: Users },
            { value: 'departments', label: '🏢 Departments', icon: Building2 },
          ].map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                tab === t.value
                  ? 'bg-primary-700 text-white shadow-lg shadow-primary-700/20'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <t.icon size={16} />
              {t.label}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Citizen Leaderboard */}
      {tab === 'citizens' && (
        <div>
          {/* Ward Filter */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
              Ranked by Impact Score
            </p>
            <select
              className="input-field w-auto text-sm"
              value={wardFilter}
              onChange={(e) => setWardFilter(e.target.value)}
            >
              <option value="">All Wards</option>
              {BHOPAL_WARDS.map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>

          <Card hover={false} className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-surface-border">
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-16">Rank</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Citizen</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Impact</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Ward</th>
                    <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Reports</th>
                  </tr>
                </thead>
                <tbody>
                  {citizens.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-sm text-gray-400">
                        No data yet — be the first to report!
                      </td>
                    </tr>
                  ) : (
                    citizens.map((user, i) => (
                      <motion.tr
                        key={user.userId}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.04 }}
                        className={`border-b border-surface-border hover:bg-gray-50 transition-colors ${
                          i < 3 ? 'bg-amber-50/30' : ''
                        }`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            {RANK_MEDALS[user.rank] ? (
                              <span className="text-xl">{RANK_MEDALS[user.rank].emoji}</span>
                            ) : (
                              <span className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500">
                                {user.rank}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center">
                              <span className="text-sm font-bold text-primary-700">
                                {user.name?.charAt(0)?.toUpperCase() || '?'}
                              </span>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900">{user.name}</p>
                              <p className="text-[11px] text-gray-400">Trust: {user.trustScore}%</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-bold font-mono text-primary-700">
                              {user.impactScore}
                            </span>
                            <ImpactBadge score={user.impactScore} />
                          </div>
                          <div className="flex gap-1 mt-1">
                            {[...Array(Math.min(5, Math.ceil(user.impactScore / 200)))].map((_, j) => (
                              <span key={j} className="text-[10px]">⭐</span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 hidden sm:table-cell">
                          <span className="text-sm text-gray-500">{user.ward}</span>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <span className="text-sm font-bold text-gray-900">{user.totalReports}</span>
                          <span className="text-[11px] text-success-600 ml-1">({user.verifiedReports} ✓)</span>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Department Leaderboard (Accountability) */}
      {tab === 'departments' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
              Ranked by Performance Score
            </p>
            <span className="text-xs text-gray-400">Lower score = needs attention</span>
          </div>

          <Card hover={false} className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-surface-border">
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 w-16">Rank</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Department</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Score</th>
                    <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Resolution</th>
                    <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Pending</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((dept, i) => (
                    <motion.tr
                      key={dept._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className={`border-b border-surface-border hover:bg-gray-50 transition-colors ${
                        dept.performanceScore < 50 ? 'bg-danger-50/30' :
                        dept.performanceScore < 65 ? 'bg-warning-50/20' :
                        dept.performanceScore >= 80 ? 'bg-success-50/20' : ''
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <span className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-xs font-bold ${
                          i === 0 ? 'bg-accent-500 text-white' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {dept.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{dept.name}</p>
                          <p className="text-[11px] text-gray-400 font-mono">{dept.code}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full rounded-full"
                              style={{
                                backgroundColor:
                                  dept.performanceScore >= 80 ? '#27A85E' :
                                  dept.performanceScore >= 60 ? '#C47F00' :
                                  dept.performanceScore >= 40 ? '#E07818' : '#D12B2B',
                              }}
                              initial={{ width: 0 }}
                              animate={{ width: `${dept.performanceScore}%` }}
                              transition={{ duration: 0.6, delay: 0.3 + i * 0.04 }}
                            />
                          </div>
                          <span className="text-sm font-bold font-mono">{dept.performanceScore}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 hidden sm:table-cell">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-success-600 font-medium">{dept.resolutionRate}% resolved</span>
                          <span className="text-gray-400">•</span>
                          <span className="text-gray-500">{dept.avgResolutionHours}h avg</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <span className={`text-sm font-bold ${
                          dept.pending > 10 ? 'text-danger-500' :
                          dept.pending > 5 ? 'text-warning-500' :
                          'text-success-600'
                        }`}>
                          {dept.pending}
                        </span>
                        {dept.escalated > 0 && (
                          <span className="text-[10px] text-danger-500 ml-1">⚠{dept.escalated}</span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-4 justify-center">
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-3 rounded bg-success-600/30" /> Excellent (80+)
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-3 rounded bg-warning-500/30" /> Good (60-79)
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-3 rounded bg-accent-500/30" /> Needs Work (40-59)
            </div>
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <div className="w-3 h-3 rounded bg-danger-500/30" /> Critical (below 40)
            </div>
          </div>
        </div>
      )}
    </div>
  );
}