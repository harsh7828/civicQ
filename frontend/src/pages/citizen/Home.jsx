import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Camera, Brain, CheckCircle, ArrowRight, TrendingUp, Users, MapPin, Award } from 'lucide-react';
import { analyticsAPI } from '../../services/api';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { getHealthScoreColor, formatNumber } from '../../utils/formatters';

function AnimatedCounter({ value, duration = 1.5 }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let start = 0;
    const end = parseInt(value) || 0;
    if (end === 0) return;
    const step = end / (duration * 60);
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [value, duration]);
  return <span>{formatNumber(count)}</span>;
}

export default function Home() {
  const [stats, setStats] = useState(null);
  const [healthData, setHealthData] = useState(null);

  useEffect(() => {
    analyticsAPI.getCity().then(({ data }) => setStats(data)).catch(() => {});
    analyticsAPI.getHealthScore().then(({ data }) => setHealthData(data)).catch(() => {});
  }, []);

  const steps = [
    { icon: Camera, title: 'Report', desc: 'Take a photo & describe the issue', color: '#F28C2A' },
    { icon: Brain, title: 'AI Analyzes', desc: 'AI classifies severity & type instantly', color: '#3D6494' },
    { icon: Users, title: 'Admin Acts', desc: 'Assigned to the right department', color: '#C47F00' },
    { icon: CheckCircle, title: 'Verified Fixed', desc: 'AI verifies the fix with before/after photos', color: '#27A85E' },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-primary-900 overflow-hidden">
        <div className="absolute inset-0">
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full"
              style={{
                width: 50 + i * 40,
                height: 50 + i * 40,
                background: `radial-gradient(circle, rgba(242,140,42,${0.06 + i * 0.01}) 0%, transparent 70%)`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -20, 0],
                x: [0, 10, 0],
                scale: [1, 1.05, 1],
              }}
              transition={{ duration: 6 + i * 0.5, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 bg-accent-500/10 border border-accent-500/20 rounded-full px-4 py-1.5 text-accent-300 text-sm font-medium mb-6">
              <Award size={14} /> India's First AI-Powered Civic Platform
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold text-white mb-6 leading-tight max-w-3xl">
              Your city listens.<br />
              <span className="text-accent-400">AI verifies.</span>
            </h1>
            <p className="text-lg text-gray-300 max-w-2xl mb-8">
              Report civic issues with a photo. Our AI classifies them instantly, routes to the right department, and verifies the fix — creating real accountability.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/report">
                <Button variant="accent" size="lg" icon={Camera}>Report Issue</Button>
              </Link>
              <Link to="/health-score">
                <Button variant="outline" size="lg" className="border-gray-500 text-white hover:bg-primary-800">
                  View City Score <ArrowRight size={16} />
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Live Stats Bar */}
      <section className="bg-white border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { label: 'Total Issues', value: stats?.summary?.total || 35, icon: MapPin, color: 'text-primary-600' },
              { label: 'Resolved', value: stats?.summary?.verified || 5, icon: CheckCircle, color: 'text-success-600' },
              { label: 'Pending', value: stats?.summary?.pending || 10, icon: TrendingUp, color: 'text-warning-600' },
              { label: 'City Score', value: stats?.summary?.cityScore || 72, icon: Award, color: 'text-accent-600' },
            ].map((stat, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gray-50 ${stat.color}`}>
                    <stat.icon size={20} />
                  </div>
                  <div>
                    <p className="text-2xl font-display font-bold text-gray-900">
                      <AnimatedCounter value={stat.value} />
                    </p>
                    <p className="text-xs text-gray-500">{stat.label}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-surface-page">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-display font-bold text-gray-900 mb-3">How CIVFIX Works</h2>
            <p className="text-gray-500 max-w-lg mx-auto">From reporting to verified resolution — every step is tracked, transparent, and AI-powered.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-0 relative">
            {/* Connector line — desktop only */}
            <div className="hidden md:block absolute top-12 left-[12.5%] right-[12.5%] h-px bg-gradient-to-r from-transparent via-gray-200 to-transparent z-0" />
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 * i }}
                className="relative z-10 px-3"
              >
                <Card delay={0.15 * i} className="text-center relative">
                  {/* Step number connector dot */}
                  <div
                    className="hidden md:flex absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 border-white items-center justify-center text-white text-xs font-bold shadow-md"
                    style={{ backgroundColor: step.color }}
                  >
                    {i + 1}
                  </div>
                  <div className="absolute top-4 right-4 text-4xl font-display font-bold text-gray-100">
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 mt-2"
                    style={{ backgroundColor: step.color + '15', color: step.color }}
                  >
                    <step.icon size={26} />
                  </div>
                  <h3 className="text-lg font-display font-semibold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-gray-500">{step.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Ward Health Preview */}
      {healthData?.wardScores?.length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-display font-bold text-gray-900">Ward Health Scores</h2>
                <p className="text-sm text-gray-500 mt-1">Live civic health of Bhopal wards</p>
              </div>
              <Link to="/health-score" className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
                View All <ArrowRight size={14} />
              </Link>
            </div>
            <div className="space-y-3">
              {healthData.wardScores.slice(0, 5).map((ward, i) => (
                <motion.div key={ward.ward} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 * i }}>
                  <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                    <span className="text-sm font-medium text-gray-600 w-20">{ward.ward}</span>
                    <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: getHealthScoreColor(ward.score) }}
                        initial={{ width: 0 }}
                        animate={{ width: `${ward.score}%` }}
                        transition={{ duration: 0.8, delay: 0.1 * i }}
                      />
                    </div>
                    <span className="text-sm font-bold w-10 text-right" style={{ color: getHealthScoreColor(ward.score) }}>
                      {ward.score}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20 bg-primary-900 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 left-10 w-40 h-40 rounded-full border-2 border-accent-500" />
          <div className="absolute bottom-10 right-20 w-60 h-60 rounded-full border border-accent-500" />
        </div>
        <div className="relative max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
            Your city needs your voice
          </h2>
          <p className="text-gray-300 text-lg mb-8">
            Every report makes your neighborhood better. Start by reporting the issue closest to you.
          </p>
          <Link to="/report">
            <Button variant="accent" size="lg" icon={Camera}>Report Your First Issue</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}