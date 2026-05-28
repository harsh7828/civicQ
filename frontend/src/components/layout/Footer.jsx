import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-primary-900 text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-accent-500 rounded-lg flex items-center justify-center">
                <Shield size={18} className="text-white" />
              </div>
              <span className="text-xl font-display font-bold">CIVFIX</span>
            </div>
            <p className="text-gray-400 text-sm max-w-md">
              India&apos;s first AI-powered civic accountability platform. Report issues, track resolutions, and hold your city accountable — with AI verification.
            </p>
          </div>
          <div>
            <h4 className="font-display font-semibold mb-4 text-gray-200">Platform</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li><Link to="/report" className="hover:text-accent-400 transition-colors">Report Issue</Link></li>
              <li><Link to="/nearby" className="hover:text-accent-400 transition-colors">Nearby Issues</Link></li>
              <li><Link to="/health-score" className="hover:text-accent-400 transition-colors">City Health Score</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display font-semibold mb-4 text-gray-200">Contact</h4>
            <ul className="space-y-2 text-sm text-gray-400">
              <li>Bhopal Municipal Corporation</li>
              <li>Civic Centre, Bhopal</li>
              <li>Madhya Pradesh 462038</li>
              <li className="text-accent-400">support@civfix.in</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-primary-700 mt-8 pt-6 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} CIVFIX. Built for Smart City Mission, India.</p>
        </div>
      </div>
    </footer>
  );
}
