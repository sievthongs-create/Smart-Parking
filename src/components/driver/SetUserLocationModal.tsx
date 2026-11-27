import React, { useState } from 'react';
import { useParking } from '../../context/ParkingContext';
import {
  MapPin,
  Crosshair,
  Navigation,
  Radio,
  CheckCircle2,
  X,
  Compass,
  Sparkles,
  Search,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';

interface PresetLocation {
  id: string;
  name: string;
  nameKh: string;
  district: string;
  lat: number;
  lng: number;
  emoji: string;
  category: 'landmark' | 'mall' | 'hub' | 'hospital' | 'transit';
}

const CAMBODIA_PRESET_LOCATIONS: PresetLocation[] = [
  {
    id: 'loc-royal-palace',
    name: 'Royal Palace & Riverside',
    nameKh: 'ព្រះបរមរាជវាំង និងមាត់ទន្លេ',
    district: 'Daun Penh',
    lat: 11.56365,
    lng: 104.93081,
    emoji: '👑',
    category: 'landmark'
  },
  {
    id: 'loc-vattanac-tower',
    name: 'Vattanac Capital & Exchange Sq',
    nameKh: 'វឌ្ឍនៈ កាពីតាល និងអ៊ិចឆេងស្ឃែរ',
    district: 'Daun Penh',
    lat: 11.57349,
    lng: 104.91878,
    emoji: '🏢',
    category: 'hub'
  },
  {
    id: 'loc-aeon-1',
    name: 'AEON Mall Phnom Penh (AEON 1)',
    nameKh: 'ផ្សារទំនើបអ៊ីអន ១',
    district: 'Chamkar Mon',
    lat: 11.5480,
    lng: 104.9337,
    emoji: '🛍️',
    category: 'mall'
  },
  {
    id: 'loc-aeon-2',
    name: 'AEON Mall Sen Sok City (AEON 2)',
    nameKh: 'ផ្សារទំនើបអ៊ីអន សែនសុខ (អ៊ីអន ២)',
    district: 'Sen Sok',
    lat: 11.60025,
    lng: 104.88536,
    emoji: '🏬',
    category: 'mall'
  },
  {
    id: 'loc-indep-monument',
    name: 'Independence Monument & BKK1',
    nameKh: 'វិមានឯករាជ្យ និងបឹងកេងកង១',
    district: 'Boeng Keng Kang',
    lat: 11.5564,
    lng: 104.9282,
    emoji: '🏛️',
    category: 'landmark'
  },
  {
    id: 'loc-olympic-stadium',
    name: 'National Olympic Stadium',
    nameKh: 'ពហុកីឡដ្ឋានជាតិអូឡាំពិក',
    district: 'Prampi Makara',
    lat: 11.5583,
    lng: 104.9119,
    emoji: '🏟️',
    category: 'hub'
  },
  {
    id: 'loc-rupp-campus',
    name: 'RUPP Campus (Russian Blvd)',
    nameKh: 'សាកលវិទ្យាល័យភូមិន្ទភ្នំពេញ (RUPP)',
    district: 'Tuol Kork',
    lat: 11.5690,
    lng: 104.8914,
    emoji: '🎓',
    category: 'hub'
  },
  {
    id: 'loc-russian-market',
    name: 'Russian Market (Phsar Toul Tompoung)',
    nameKh: 'ផ្សារទួលទំពូង (ផ្សាររុស្ស៊ី)',
    district: 'Chamkar Mon',
    lat: 11.5434,
    lng: 104.9150,
    emoji: '🏺',
    category: 'landmark'
  },
  {
    id: 'loc-calmette',
    name: 'Calmette Hospital (Monivong Blvd)',
    nameKh: 'មន្ទីរពេទ្យកាល់ម៉ែត',
    district: 'Daun Penh',
    lat: 11.58132,
    lng: 104.91582,
    emoji: '🏥',
    category: 'hospital'
  },
  {
    id: 'loc-airport-pnh',
    name: 'Phnom Penh Int’l Airport (PNH)',
    nameKh: 'អាកាសយានដ្ឋានអន្តរជាតិភ្នំពេញ',
    district: 'Pur Senchey',
    lat: 11.5466,
    lng: 104.8440,
    emoji: '✈️',
    category: 'transit'
  },
  {
    id: 'loc-koh-pich',
    name: 'Diamond Island (Koh Pich)',
    nameKh: 'កោះពេជ្រ',
    district: 'Chamkar Mon',
    lat: 11.5543,
    lng: 104.9412,
    emoji: '💎',
    category: 'hub'
  },
  {
    id: 'loc-central-market',
    name: 'Central Market (Phsar Thmey)',
    nameKh: 'ផ្សារធំថ្មី',
    district: 'Daun Penh',
    lat: 11.56945,
    lng: 104.92111,
    emoji: '🏪',
    category: 'landmark'
  }
];

export const SetUserLocationModal: React.FC = () => {
  const {
    userLocation,
    setUserLocation,
    setUserLocationCustom,
    detectCurrentLocationAuto,
    isLocatingUser,
    isLiveTracking,
    setIsLiveTracking,
    isLocationModalOpen,
    setIsLocationModalOpen,
    setMapPickingMode,
    setDriverTab,
    locationError,
    lang
  } = useParking();

  const [activeTab, setActiveTab] = useState<'presets' | 'address' | 'gps' | 'custom'>('presets');
  const [searchQuery, setSearchQuery] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);
  const [customLat, setCustomLat] = useState<string>(userLocation.lat.toString());
  const [customLng, setCustomLng] = useState<string>(userLocation.lng.toString());
  const [customLabel, setCustomLabel] = useState<string>('');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  if (!isLocationModalOpen) return null;

  const showNotification = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleSearchAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressInput.trim()) return;
    setIsGeocoding(true);
    setGeocodeError(null);

    try {
      try {
        const geoRes = await fetch(`/api/maps/geocode?address=${encodeURIComponent(addressInput.trim())}`);
        if (geoRes.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        } else if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData?.status === 'OVER_QUERY_LIMIT' || geoData?.error?.status === 'RESOURCE_EXHAUSTED') {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          } else if (geoData?.status === 'OK' && geoData?.results?.[0]) {
            const top = geoData.results[0];
            const lat = top.geometry?.location?.lat;
            const lng = top.geometry?.location?.lng;
            if (typeof lat === 'number' && typeof lng === 'number') {
              const name = top.formatted_address?.split(',').slice(0, 3).join(',') || addressInput.trim();
              setUserLocationCustom(lat, lng, name, name);
              showNotification(`Location set to: ${name}`);
              setTimeout(() => setIsLocationModalOpen(false), 700);
              setIsGeocoding(false);
              return;
            }
          }
        }
      } catch {
        // Fall back to OpenStreetMap Nominatim below
      }

      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressInput.trim())}&limit=1`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          const name = data[0].display_name.split(',').slice(0, 3).join(',');
          setUserLocationCustom(lat, lng, name, name);
          showNotification(`Location set to: ${name}`);
          setTimeout(() => setIsLocationModalOpen(false), 700);
          setIsGeocoding(false);
          return;
        }
      }
      setGeocodeError('Could not find that address. Please try another address or choose a landmark.');
    } catch {
      setGeocodeError('Unable to resolve address right now. You can pick on the map or select a landmark.');
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleSelectPreset = (preset: PresetLocation) => {
    setUserLocationCustom(
      preset.lat,
      preset.lng,
      preset.name,
      preset.nameKh
    );
    showNotification(lang === 'kh' ? `បានកំណត់ទីតាំង៖ ${preset.nameKh}` : `Location set to ${preset.name}`);
    setTimeout(() => {
      setIsLocationModalOpen(false);
    }, 600);
  };

  const handleTriggerGpsAuto = () => {
    detectCurrentLocationAuto((loc) => {
      if (loc.isOutsidePhnomPenhFallback) {
        showNotification(
          lang === 'kh'
            ? (loc.fallbackNoticeKh || 'ទីតាំង GPS ស្ថិតនៅក្រៅភ្នំពេញ។ បានកំណត់ទៅមជ្ឈមណ្ឌលរាជធានីភ្នំពេញ។')
            : (loc.fallbackNotice || 'GPS is outside Phnom Penh. Centered on Phnom Penh City Center.')
        );
      } else {
        const methodLabel = loc.detectionMethod === 'ip' ? 'IP Geolocation' : 'GPS Sensor';
        showNotification(
          lang === 'kh'
            ? `បានចាប់ទីតាំង ${methodLabel} ជាក់ស្តែង៖ (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)})`
            : `Real Location Detected via ${methodLabel}: ${loc.name || `(${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)})`}`
        );
      }
      setTimeout(() => {
        setIsLocationModalOpen(false);
      }, 1200);
    });
  };

  const handlePickOnMap = () => {
    setIsLocationModalOpen(false);
    setDriverTab('map');
    setMapPickingMode('user_location');
  };

  const handleApplyCustomCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const latNum = parseFloat(customLat);
    const lngNum = parseFloat(customLng);

    if (isNaN(latNum) || isNaN(lngNum) || latNum < -90 || latNum > 90 || lngNum < -180 || lngNum > 180) {
      showNotification('Please enter valid coordinates (-90 to 90 for Lat, -180 to 180 for Lng)');
      return;
    }

    const label = customLabel.trim() || `GPS (${latNum.toFixed(4)}, ${lngNum.toFixed(4)})`;
    setUserLocationCustom(latNum, lngNum, label, label);
    showNotification(`Live location updated to ${label}`);
    setTimeout(() => {
      setIsLocationModalOpen(false);
    }, 600);
  };

  const filteredPresets = CAMBODIA_PRESET_LOCATIONS.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.nameKh.includes(q) ||
      p.district.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsLocationModalOpen(false);
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden relative">
        
        {/* Floating Success Toast */}
        {successToast && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 bg-emerald-700 text-white px-4 py-2 rounded-full text-xs font-bold shadow-xl flex items-center gap-2 animate-bounce">
            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/30 border border-indigo-400/40 flex items-center justify-center text-emerald-300 shadow-md">
              <Crosshair className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  {lang === 'kh' ? 'កំណត់ទីតាំងអ្នកប្រើប្រាស់ជាក់ស្តែង' : 'Set Current User Live Location'}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  userLocation.isAutoDetected
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-blue-500/20 text-blue-200 border border-blue-400/30'
                }`}>
                  {userLocation.isAutoDetected ? 'Live GPS' : 'Set'}
                </span>
              </div>
              <p className="text-xs text-indigo-200/80">
                {lang === 'kh'
                  ? 'កំណត់ទីតាំងរបស់អ្នកដើម្បីគណនាចម្ងាយចំណត និងផ្លូវធ្វើដំណើរ'
                  : 'Update your current GPS point to recalculate parking distances'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsLocationModalOpen(false)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Current Active Location Display Card */}
        <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 ${
              userLocation.isAutoDetected ? 'bg-emerald-600' : 'bg-indigo-600'
            }`}>
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-500 text-[10px] uppercase tracking-wider">
                  Current Active Position
                </span>
                {userLocation.isAutoDetected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                )}
              </div>
              <p className="font-black text-slate-900 truncate text-xs sm:text-sm">
                {lang === 'kh' && userLocation.nameKh ? userLocation.nameKh : (userLocation.name || 'Current Location')}
              </p>
              <p className="font-mono text-[11px] text-slate-500">
                {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                {userLocation.accuracy ? ` · ±${userLocation.accuracy}m accuracy` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTriggerGpsAuto}
            disabled={isLocatingUser}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 font-bold border border-slate-200 shadow-xs flex items-center gap-1.5 shrink-0 transition cursor-pointer"
            title="Refresh GPS"
          >
            {isLocatingUser ? (
              <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
            )}
            <span>Auto GPS</span>
          </button>
        </div>

        {userLocation.isOutsidePhnomPenhFallback && (
          <div className="mx-4 mt-3 p-2.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-xs font-medium flex items-start gap-2">
            <span className="shrink-0">📍</span>
            <span>
              {lang === 'kh'
                ? (userLocation.fallbackNoticeKh || 'ទីតាំង GPS របស់អ្នកស្ថិតនៅក្រៅរាជធានីភ្នំពេញ។ បានកំណត់ទៅមជ្ឈមណ្ឌលរាជធានីភ្នំពេញ។')
                : (userLocation.fallbackNotice || 'Your detected GPS location is outside Phnom Penh. Centered on Phnom Penh City Center.')}
            </span>
          </div>
        )}

        {/* Action Tabs Bar */}
        <div className="flex border-b border-slate-200 bg-white px-4 pt-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => setActiveTab('address')}
            className={`flex-1 pb-2.5 px-2 text-xs font-bold border-b-2 text-center transition cursor-pointer whitespace-nowrap ${
              activeTab === 'address'
                ? 'border-indigo-600 text-indigo-950 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            🔍 Enter Address
          </button>
          <button
            onClick={() => setActiveTab('presets')}
            className={`flex-1 pb-2.5 px-2 text-xs font-bold border-b-2 text-center transition cursor-pointer whitespace-nowrap ${
              activeTab === 'presets'
                ? 'border-indigo-600 text-indigo-950 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            🏛️ Popular Hubs
          </button>
          <button
            onClick={() => setActiveTab('gps')}
            className={`flex-1 pb-2.5 px-2 text-xs font-bold border-b-2 text-center transition cursor-pointer whitespace-nowrap ${
              activeTab === 'gps'
                ? 'border-indigo-600 text-indigo-950 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            📍 Device GPS
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`flex-1 pb-2.5 px-2 text-xs font-bold border-b-2 text-center transition cursor-pointer whitespace-nowrap ${
              activeTab === 'custom'
                ? 'border-indigo-600 text-indigo-950 font-black'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            ⚙️ Custom Coords
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">

          {/* TAB 0: MANUAL ADDRESS SEARCH */}
          {activeTab === 'address' && (
            <div className="space-y-4">
              <form onSubmit={handleSearchAddress} className="space-y-3">
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      Enter Address or Landmark Name
                    </label>
                    <p className="text-[11px] text-slate-500 mb-2">
                      Type an address, street, or landmark in Phnom Penh to set your route origin.
                    </p>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={addressInput}
                        onChange={(e) => setAddressInput(e.target.value)}
                        placeholder="e.g. Street 240, Wat Phnom, Russian Market..."
                        className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 font-medium"
                      />
                    </div>
                  </div>

                  {geocodeError && (
                    <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl text-xs border border-rose-200 font-medium">
                      ⚠️ {geocodeError}
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handlePickOnMap}
                      className="py-2.5 px-3.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Pick on Map</span>
                    </button>
                    <button
                      type="submit"
                      disabled={isGeocoding || !addressInput.trim()}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-indigo-600/25 transition cursor-pointer flex items-center justify-center gap-2"
                    >
                      {isGeocoding ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Searching Address...</span>
                        </>
                      ) : (
                        <>
                          <Search className="w-3.5 h-3.5" />
                          <span>Set Origin Address</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>

              {/* Suggestions */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-1">
                  Quick Address Suggestions:
                </span>
                {[
                  'Independence Monument, Phnom Penh',
                  'Vattanac Capital Tower, Preah Monivong Blvd',
                  'AEON Mall Phnom Penh, Samdach Sothearos Blvd',
                  'Wat Phnom Historical Sanctuary',
                  'Phnom Penh Railway Station, Russian Blvd'
                ].map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => {
                      setAddressInput(sug);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 text-xs text-slate-700 font-medium transition cursor-pointer flex items-center justify-between group"
                  >
                    <span className="truncate">{sug}</span>
                    <span className="text-[10px] text-indigo-600 font-bold opacity-0 group-hover:opacity-100 transition shrink-0">
                      Use ➔
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 1: POPULAR HUBS & PRESETS */}
          {activeTab === 'presets' && (
            <div className="space-y-3">
              {/* Search Box */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter locations (e.g. AEON, Vattanac, BKK1, Airport)..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-9 pr-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 focus:bg-white transition"
                />
              </div>

              {/* Quick Map Pick Banner */}
              <div
                onClick={handlePickOnMap}
                className="bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-2xl p-3 flex items-center justify-between cursor-pointer transition group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Navigation className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-indigo-950">
                      Pick Directly on Google Map
                    </h4>
                    <p className="text-[11px] text-indigo-700">
                      Click anywhere on the interactive map to place your live marker
                    </p>
                  </div>
                </div>
                <div className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white text-[11px] font-bold group-hover:bg-indigo-700 transition">
                  Set on Map ➔
                </div>
              </div>

              {/* Preset Locations Grid */}
              <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
                {filteredPresets.map((preset) => {
                  const isCurrent =
                    Math.abs(userLocation.lat - preset.lat) < 0.0005 &&
                    Math.abs(userLocation.lng - preset.lng) < 0.0005;

                  return (
                    <div
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset)}
                      className={`p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between group ${
                        isCurrent
                          ? 'bg-emerald-50 border-emerald-300 ring-2 ring-emerald-200'
                          : 'bg-white hover:bg-slate-50 border-slate-200/80 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0">{preset.emoji}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-extrabold text-xs text-slate-900 truncate">
                              {lang === 'kh' ? preset.nameKh : preset.name}
                            </h4>
                            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-semibold">
                              {preset.district}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono">
                            {preset.lat.toFixed(4)}, {preset.lng.toFixed(4)}
                          </p>
                        </div>
                      </div>

                      {isCurrent ? (
                        <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-600 text-white font-extrabold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="px-2.5 py-1 rounded-xl bg-slate-100 group-hover:bg-indigo-600 group-hover:text-white text-slate-700 text-[11px] font-bold transition"
                        >
                          Select
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: DEVICE GPS & LIVE TRACKING */}
          {activeTab === 'gps' && (
            <div className="space-y-4">
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-inner">
                  <Crosshair className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Real-time GPS & Location Detection
                  </h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
                    Detects your live position via high-precision device GPS sensor with automatic reverse geocoding and fallback network IP detection.
                  </p>
                </div>

                {locationError && (
                  <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl text-xs border border-rose-200 font-medium">
                    ⚠️ {locationError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleTriggerGpsAuto}
                  disabled={isLocatingUser}
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md shadow-emerald-700/25 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isLocatingUser ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Detecting Real Location...</span>
                    </>
                  ) : (
                    <>
                      <Crosshair className="w-4 h-4" />
                      <span>Detect Real Location of User Now</span>
                    </>
                  )}
                </button>
              </div>

              {/* Continuous Live Tracking Switch */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-emerald-600" />
                    <span className="font-extrabold text-xs text-slate-900">
                      Continuous Live Tracking
                    </span>
                    {isLiveTracking && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Keep updating your location dynamically as you drive
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsLiveTracking(!isLiveTracking)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    isLiveTracking ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      isLiveTracking ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOM COORDINATES */}
          {activeTab === 'custom' && (
            <form onSubmit={handleApplyCustomCoords} className="space-y-4">
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Location Label (Optional)
                  </label>
                  <input
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="e.g. My Hotel, Office, Street 240..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Latitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={customLat}
                      onChange={(e) => setCustomLat(e.target.value)}
                      placeholder="e.g. 11.5564"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      Longitude
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={customLng}
                      onChange={(e) => setCustomLng(e.target.value)}
                      placeholder="e.g. 104.9282"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-400">
                  Tip: Phnom Penh coordinates are approximately Lat ~11.56, Lng ~104.93.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handlePickOnMap}
                  className="flex-1 py-2.5 px-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Pick on Map</span>
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/25 transition cursor-pointer"
                >
                  Apply Coordinates
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Updates all parking distances immediately</span>
          </span>
          <button
            onClick={() => setIsLocationModalOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
