import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  MapPin,
  DollarSign,
  Briefcase,
  TrendingUp,
  Globe,
  Award,
  Layers,
} from 'lucide-react';
import { getMapOpportunities } from '../services/api';

// Custom Map Marker Icon
const createCustomMarker = (count) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background: linear-gradient(135deg, #3b82f6, #14b8a6);
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 11px;
      box-shadow: 0 0 15px rgba(59, 130, 246, 0.6);
      border: 2px solid #ffffff;
    ">${count}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

export default function OpportunityMapPage() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState(null);

  useEffect(() => {
    const fetchMap = async () => {
      try {
        setLoading(true);
        const res = await getMapOpportunities();
        setLocations(res.locations || []);
        if (res.locations && res.locations.length > 0) {
          setSelectedCity(res.locations[0]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchMap();
  }, []);

  const totalMapJobs = locations.reduce((acc, curr) => acc + curr.total_jobs, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-3">
            <span>Global Opportunity Map</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-500/20 text-teal-400 border border-teal-500/30">
              {locations.length} Tech Hubs Indexed
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Geographic density of openings, regional salary medians, and local skill specializations.
          </p>
        </div>
      </div>

      {/* Map Layout Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[650px]">
        {/* Leaflet Map Card */}
        <div className="lg:col-span-8 rounded-3xl overflow-hidden border border-[#1F2E4D] bg-[#101828] relative shadow-2xl flex flex-col">
          <div className="p-3 bg-[#131D33] border-b border-[#1F2E4D] flex items-center justify-between z-10">
            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-300">
              <Layers className="w-4 h-4 text-blue-400" />
              <span>Interactive Leaflet + OpenStreetMap Engine</span>
            </div>
            <span className="text-[11px] text-teal-400 font-mono">
              {totalMapJobs.toLocaleString()} Verified Hub Opportunities
            </span>
          </div>

          <div className="flex-1 w-full relative">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <MapContainer
                center={[21.0, 78.5]}
                zoom={4.8}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom={true}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {locations.map((loc, idx) => (
                  <Marker
                    key={idx}
                    position={[loc.lat, loc.lng]}
                    icon={createCustomMarker(loc.total_jobs)}
                    eventHandlers={{
                      click: () => setSelectedCity(loc),
                    }}
                  >
                    <Popup className="custom-popup">
                      <div className="p-1 text-slate-900 text-xs font-sans">
                        <strong className="text-sm block font-bold text-slate-900">{loc.city}</strong>
                        <p className="mt-1 font-medium">{loc.total_jobs} active job openings</p>
                        <p className="font-semibold text-emerald-700">
                          Avg CTC: ₹{(Math.round(loc.avg_salary * 83.33) / 100000).toFixed(1)}L (${Math.round(loc.avg_salary).toLocaleString()})
                        </p>
                        <p className="text-[11px] text-slate-700">Top Tech: <strong>{loc.top_skill}</strong></p>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            )}
          </div>
        </div>

        {/* Right Info Sidebar: Regional Hub Highlights */}
        <div className="lg:col-span-4 rounded-3xl bg-[#131D33]/90 border border-[#1F2E4D] p-5 shadow-xl flex flex-col justify-between overflow-hidden">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3 flex items-center justify-between">
              <span>Selected Hub Intelligence</span>
              {selectedCity && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  Active Focus
                </span>
              )}
            </h3>

            {selectedCity ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-950/40 to-slate-900/60 border border-blue-500/30">
                  <div className="flex items-center space-x-2 mb-2">
                    <MapPin className="w-5 h-5 text-teal-400" />
                    <h2 className="text-lg font-extrabold text-white">{selectedCity.city}</h2>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Open Positions</span>
                      <span className="text-base font-bold text-white">{selectedCity.total_jobs}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Mean Salary</span>
                      <span className="text-base font-bold text-emerald-400">
                        ${Math.round(selectedCity.avg_salary / 1000)}k/yr
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/50 border border-slate-800">
                    <span className="text-slate-400 flex items-center space-x-2">
                      <Award className="w-4 h-4 text-amber-400" />
                      <span>Primary Demanded Skill</span>
                    </span>
                    <span className="font-semibold text-white">{selectedCity.top_skill}</span>
                  </div>

                  <div className="flex justify-between items-center p-3 rounded-xl bg-slate-900/50 border border-slate-800">
                    <span className="text-slate-400 flex items-center space-x-2">
                      <Globe className="w-4 h-4 text-teal-400" />
                      <span>Remote Flexibility</span>
                    </span>
                    <span className="font-semibold text-teal-400">
                      {selectedCity.remote_friendly ? 'High Remote %' : 'On-Site Focused'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Select any marker on the map to inspect regional data.</p>
            )}
          </div>

          {/* Regional Ranking List */}
          <div className="pt-4 border-t border-slate-800">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Top Geographic Hubs
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {locations.slice(0, 5).map((loc, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedCity(loc)}
                  className={`w-full text-left p-2 rounded-xl flex items-center justify-between text-xs transition ${
                    selectedCity?.city === loc.city
                      ? 'bg-blue-600/20 border border-blue-500/40 text-blue-200'
                      : 'hover:bg-slate-800/50 text-slate-300'
                  }`}
                >
                  <span className="font-medium truncate">{loc.city}</span>
                  <span className="text-[11px] font-bold text-slate-400">{loc.total_jobs} jobs</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
