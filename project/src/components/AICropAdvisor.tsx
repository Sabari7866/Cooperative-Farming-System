import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import Icon from './Icon';
import { fetchLiveWeather, deriveIrrigationAdvice, LiveWeather } from '../utils/weather';
import { useLands } from '../hooks/useApi';
import { useI18n } from '../utils/i18n';
import { getSession } from '../utils/auth';
import { useToast } from './Toast';
import AIChatLauncher from './AIChatLauncher';
import {
  GrowthStageId,
  SUPPORTED_CROPS,
  getCropProfile,
  getRegisteredCropTimeline,
} from '../utils/cropGuide';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface AICropAdvisorProps {
  embeddedMode?: boolean;
}

const AICropAdvisor = ({ embeddedMode = false }: AICropAdvisorProps) => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const session = getSession();
  const currentUserId = localStorage.getItem('currentUserId') || session?.id || undefined;
  const { data: rawLands } = useLands(currentUserId);

  const lands = useMemo(() => {
    const dbLands = (rawLands || []).filter(
      (l: any) => !currentUserId || l.userId === currentUserId,
    );
    if (dbLands.length > 0) return dbLands;

    // Fallback to crops saved during farmer registration if DB has no land entries yet
    if (session?.currentCrops && session.currentCrops.length > 0) {
      return session.currentCrops.map((cropName, idx) => ({
        id: `session-crop-${idx}`,
        name: session.farmLocation ? `${session.farmLocation} - ${cropName}` : `Registered ${cropName}`,
        location: session.farmLocation || 'Registered Farm',
        crop: cropName,
        acreage: session.farmAreaAcres
          ? Number((session.farmAreaAcres / session.currentCrops!.length).toFixed(1))
          : 1,
        stage: 'growing',
        status: 'growing',
        plantedDate: new Date().toISOString().split('T')[0],
        soilType: 'loam',
        irrigationType: 'drip',
        coordinates:
          session.farmLatitude && session.farmLongitude
            ? { lat: session.farmLatitude, lng: session.farmLongitude }
            : undefined,
      }));
    }
    return [];
  }, [rawLands, currentUserId, session]);

  const [selectedLandIndex, setSelectedLandIndex] = useState<number>(0);
  const [selectedCrop, setSelectedCrop] = useState<string>('rice');
  const [selectedStage, setSelectedStage] = useState<GrowthStageId>('growing');
  const [currentLandLocation, setCurrentLandLocation] = useState<{ lat: number; lon: number } | null>(
    null,
  );
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('agri_completed_crop_steps') || '{}');
    } catch {
      return {};
    }
  });

  const stages = [
    { id: 'sowing' as GrowthStageId, name: 'Sowing', description: 'Seed preparation and planting', icon: '🌱' },
    { id: 'growing' as GrowthStageId, name: 'Growing', description: 'Vegetative growth phase', icon: '🌿' },
    { id: 'flowering' as GrowthStageId, name: 'Flowering', description: 'Reproductive phase', icon: '🌸' },
    { id: 'harvest' as GrowthStageId, name: 'Harvest', description: 'Maturity and harvesting', icon: '🌾' },
  ];

  const [rawWeather, setRawWeather] = useState<LiveWeather | null>(null);
  const [liveWeather, setLiveWeather] = useState<{
    temp: string;
    humidity: string;
    wind: string;
    windNumber: string;
    windUnit: string;
    forecast: string;
    moisture: string;
    daily: any[];
  }>({
    temp: '—',
    humidity: '—',
    wind: '—',
    windNumber: '—',
    windUnit: 'km/h',
    forecast: '—',
    moisture: '—',
    daily: [],
  });

  const activeLand: any =
    lands && lands.length > 0 && selectedLandIndex < lands.length ? lands[selectedLandIndex] : null;

  useEffect(() => {
    if (lands.length > 0 && selectedLandIndex >= lands.length) {
      setSelectedLandIndex(0);
    }
  }, [lands.length, selectedLandIndex]);

  useEffect(() => {
    if (!activeLand) return;
    const stageMap: Record<string, GrowthStageId> = {
      preparation: 'sowing',
      sowing: 'sowing',
      growing: 'growing',
      flowering: 'flowering',
      harvest: 'harvest',
    };

    const lat = activeLand.coordinates?.lat ?? activeLand.latitude;
    const lon = activeLand.coordinates?.lng ?? activeLand.longitude;
    if (lat && lon && Number(lat) !== 0 && Number(lon) !== 0) {
      setCurrentLandLocation({
        lat: Number(lat),
        lon: Number(lon),
      });
    }

    const landCropName =
      Array.isArray(activeLand.crops) && activeLand.crops.length > 0
        ? activeLand.crops[0].crop
        : activeLand.crop;
    if (landCropName) {
      setSelectedCrop(String(landCropName).toLowerCase());
    }

    const landStageRaw =
      Array.isArray(activeLand.crops) && activeLand.crops.length > 0
        ? activeLand.crops[0].stage
        : activeLand.status || activeLand.stage;

    const timeline = getRegisteredCropTimeline({
      cropName: landCropName,
      plantedDate: activeLand.plantedDate,
      registeredStage: landStageRaw,
      soilType: activeLand.soilType,
      irrigationType: activeLand.irrigationType,
    });
    setSelectedStage(stageMap[(landStageRaw || '').toLowerCase()] || timeline.currentStage);
  }, [activeLand]);

  useEffect(() => {
    const getForecast = async (lat: number, lon: number) => {
      try {
        const w = await fetchLiveWeather(lat, lon);
        setRawWeather(w);
        setLiveWeather({
          temp: `${w.temperatureC}°C`,
          humidity: `${w.humidity}%`,
          wind: `${w.windKph} km/h`,
          windNumber: `${w.windKph}`,
          windUnit: 'km/h',
          forecast: `${w.daily[0]?.rainfallMm || 0}mm today, POP ${Math.round((w.daily[0]?.pop || 0) * 100)}%`,
          moisture:
            w.soilMoistureVolumetric !== null
              ? `${Math.round(w.soilMoistureVolumetric * 100)}%`
              : '—',
          daily: w.daily,
        });
      } catch {
        // Ignore network/weather fetch errors and keep current display
      }
    };

    if (currentLandLocation) {
      getForecast(currentLandLocation.lat, currentLandLocation.lon);
    } else if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => getForecast(pos.coords.latitude, pos.coords.longitude),
        () => getForecast(11.0168, 76.9558),
      );
    } else {
      getForecast(11.0168, 76.9558);
    }
  }, [currentLandLocation]);

  const cropTimeline = useMemo(
    () =>
      getRegisteredCropTimeline({
        cropName: selectedCrop,
        plantedDate: activeLand?.plantedDate,
        registeredStage: selectedStage,
        soilType: activeLand?.soilType,
        irrigationType: activeLand?.irrigationType,
      }),
    [selectedCrop, activeLand?.plantedDate, activeLand?.soilType, activeLand?.irrigationType, selectedStage],
  );

  const weatherIrrigationNote = useMemo(() => {
    if (!rawWeather) return null;
    return deriveIrrigationAdvice(rawWeather, selectedCrop);
  }, [rawWeather, selectedCrop]);

  const getCurrentAdvice = () => {
    const profile = getCropProfile(selectedCrop);
    return profile.stages[selectedStage] || profile.stages.growing;
  };

  const toggleStepDone = (stepNum: number) => {
    const key = `${activeLand?.id || selectedCrop}-step-${stepNum}`;
    setCompletedSteps((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem('agri_completed_crop_steps', JSON.stringify(next));
      return next;
    });
  };

  const generatePDF = React.useCallback(() => {
    const profile = getCropProfile(selectedCrop);
    const stageName = stages.find((s) => s.id === selectedStage)?.name || 'Stage';
    const advice = getCurrentAdvice();

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFillColor(34, 197, 94);
    doc.rect(0, 0, pageWidth, 40, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('AgriSmart', 15, 20);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('AI Crop Advisor & Step-by-Step Care Plan', 15, 28);
    doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 15, 34);

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('CROP REPORT', pageWidth - 15, 25, { align: 'right' });

    doc.setFillColor(240, 240, 240);
    doc.rect(15, 48, pageWidth - 30, 28, 'F');

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.text(`Crop: ${profile.name} (${profile.season})`, 20, 58);
    doc.text(`Stage: ${stageName} | Cycle: ${profile.totalDays} days`, 20, 65);
    if (activeLand) {
      doc.text(
        `Land: ${activeLand.name} (${activeLand.acreage} ac, Soil: ${activeLand.soilType || 'N/A'})`,
        20,
        72,
      );
    }

    doc.setFontSize(13);
    doc.text('Weather & Conditions', 15, 86);

    autoTable(doc, {
      startY: 90,
      head: [['Parameter', 'Value']],
      body: [
        ['Temperature', liveWeather.temp],
        ['Humidity', liveWeather.humidity],
        ['Wind', liveWeather.wind],
        ['Soil Moisture', liveWeather.moisture],
      ],
      theme: 'grid',
      headStyles: { fillColor: [34, 197, 94] },
    });

    const afterWeatherY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(13);
    doc.text('Step-by-Step Care Plan', 15, afterWeatherY);

    autoTable(doc, {
      startY: afterWeatherY + 4,
      head: [['Step', 'Timing', 'Action Required']],
      body: cropTimeline.steps.map((s) => [
        `${s.stepNumber}. ${s.title}`,
        s.timing,
        s.action,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [16, 185, 129] },
      styles: { fontSize: 8.5 },
    });

    let y = (doc as any).lastAutoTable.finalY + 10;
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(13);
    doc.text('Stage Recommendations', 15, y);
    y += 7;
    doc.setFontSize(9.5);
    for (const [label, text] of [
      ['Irrigation', advice.irrigation],
      ['Fertilizer', advice.fertilizer],
      ['Pest Control', advice.pestControl],
    ]) {
      doc.setFont('helvetica', 'bold');
      doc.text(`${label}:`, 15, y);
      y += 4;
      doc.setFont('helvetica', 'normal');
      const wrapped = doc.splitTextToSize(text, pageWidth - 30);
      doc.text(wrapped, 15, y);
      y += wrapped.length * 4 + 4;
    }

    doc.setFontSize(8);
    doc.setTextColor(128);
    const footerY = doc.internal.pageSize.getHeight() - 12;
    doc.text('AgriSmart - AI Crop Advisor', pageWidth / 2, footerY, { align: 'center' });

    doc.save(`AgriSmart_${profile.name}_${stageName}_${Date.now()}.pdf`);
  }, [selectedCrop, selectedStage, liveWeather, activeLand, cropTimeline.steps]);

  const { addToast } = useToast();

  const saveCurrentAdvice = React.useCallback(() => {
    try {
      const advice = getCurrentAdvice();
      const entry = {
        id: Date.now().toString(),
        savedAt: new Date().toISOString(),
        crop: selectedCrop,
        stage: selectedStage,
        advice,
      };
      const existing = JSON.parse(localStorage.getItem('savedAdvice') || '[]');
      existing.unshift(entry);
      localStorage.setItem('savedAdvice', JSON.stringify(existing.slice(0, 50)));
      addToast({
        type: 'success',
        title: 'Advice saved',
        message: `${selectedCrop} - ${selectedStage} advice saved.`,
      });
    } catch {
      addToast({ type: 'error', title: 'Save failed', message: 'Could not save advice' });
    }
  }, [selectedCrop, selectedStage, addToast]);

  const [showSavedModal, setShowSavedModal] = React.useState(false);
  const [savedItems, setSavedItems] = React.useState<any[]>([]);

  const refreshSaved = React.useCallback(() => {
    try {
      const arr = JSON.parse(localStorage.getItem('savedAdvice') || '[]');
      setSavedItems(arr);
    } catch {
      setSavedItems([]);
    }
  }, []);

  React.useEffect(() => {
    if (showSavedModal) refreshSaved();
  }, [showSavedModal, refreshSaved]);

  const activeProfile = getCropProfile(selectedCrop);
  const currentAdvice = getCurrentAdvice();
  const priorityConfig = {
    high: {
      bg: 'from-red-600 to-rose-700',
      badge: 'bg-red-800/40 text-red-100',
      label: '🔴 High Priority',
    },
    medium: {
      bg: 'from-amber-500 to-orange-600',
      badge: 'bg-amber-800/40 text-amber-100',
      label: '🟡 Medium Priority',
    },
    low: {
      bg: 'from-emerald-600 to-green-700',
      badge: 'bg-emerald-800/40 text-emerald-100',
      label: '🟢 Low Priority',
    },
  };
  const priorityStyle = priorityConfig[currentAdvice.priority] || priorityConfig.medium;

  return (
    <div
      className={
        embeddedMode
          ? 'flex w-full h-full overflow-hidden bg-slate-50'
          : 'flex h-screen w-screen overflow-hidden bg-slate-50'
      }
    >
      {/* Sidebar - hidden in embedded mode */}
      <div
        className={
          embeddedMode
            ? 'hidden'
            : 'hidden lg:flex flex-col w-80 bg-white/70 backdrop-blur-3xl shadow-premium border-r border-emerald-50 relative overflow-hidden h-screen elite-border-glow shrink-0'
        }
      >
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-600 via-green-400 to-amber-400"></div>

        <div className="p-8 border-b border-emerald-50/50 relative z-10">
          <div className="flex flex-col gap-4">
            <div
              className="flex items-center space-x-4 cursor-pointer"
              onClick={() => navigate('/farm-owner')}
            >
              <div className="w-14 h-14 bg-white rounded-2xl shadow-2xl flex items-center justify-center border border-emerald-50 group hover:rotate-6 transition-transform">
                <img
                  src="/logo.png"
                  alt="Logo"
                  className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                />
              </div>
              <div>
                <h1 className="text-3xl font-black tracking-tighter leading-none">
                  <span className="text-slate-900">Agri</span>
                  <span className="text-emerald-600">Smart</span>
                </h1>
                <p className="text-[10px] text-emerald-600/60 font-black tracking-[0.1em] uppercase mt-2 italic">
                  The future of farming is smart.
                </p>
              </div>
            </div>
          </div>
        </div>

        <nav className="p-6 flex-grow overflow-y-auto space-y-6 custom-scrollbar">
          <ul className="space-y-3">
            {[
              { id: 'dashboard', icon: 'Home', label: 'Main Dashboard' },
              { id: 'doctor', icon: 'Crown', label: 'AGRI DOCTOR', badge: 'v12.0' },
              { id: 'advice', icon: 'Zap', label: 'AGRI INTELLIGENCE', active: true },
              { id: 'land', icon: 'MapPin', label: t('nav_my_land') },
              { id: 'jobs', icon: 'Users', label: t('nav_posted_jobs') },
            ].map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => navigate('/farm-owner')}
                  className={`w-full flex items-center space-x-4 px-6 py-5 rounded-[2rem] transition-all duration-300 group relative ${
                    item.active
                      ? 'bg-emerald-600 text-white shadow-premium'
                      : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-900'
                  }`}
                >
                  <Icon
                    name={item.icon as any}
                    className={`h-6 w-6 transition-transform duration-300 ${
                      item.active ? 'scale-110 rotate-3' : 'group-hover:scale-110'
                    }`}
                  />
                  <span
                    className={`font-black tracking-tight text-sm uppercase ${
                      item.active ? 'opacity-100' : 'opacity-70 group-hover:opacity-100'
                    }`}
                  >
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="ml-auto text-[8px] px-2 py-0.5 rounded-full font-black text-white bg-amber-500 shadow-sm border border-white/20">
                      {item.badge}
                    </span>
                  )}
                  {item.active && (
                    <div className="absolute left-0 w-1.5 h-8 bg-white/50 rounded-full ml-1" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-6 bg-emerald-50/30 border-t border-emerald-50/50">
          <div className="flex items-center space-x-4 p-4 rounded-3xl bg-white/60 backdrop-blur-md border border-white shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white font-black shadow-lg">
              EA
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-black text-slate-900 truncate uppercase">Agri Admin</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]"></span>
                <p className="text-[9px] text-emerald-800 font-black truncate uppercase">
                  Premium Access
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main
        className={
          embeddedMode ? 'flex-1 relative' : 'flex-1 overflow-y-auto custom-scrollbar relative'
        }
      >
        {/* Header */}
        <div
          className={
            embeddedMode
              ? 'bg-white/80 backdrop-blur-3xl border-b border-emerald-50 shadow-sm px-6 py-3'
              : 'sticky top-0 z-40 bg-white/80 backdrop-blur-3xl border-b border-emerald-50 shadow-sm px-10 py-8'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div
                className={
                  embeddedMode
                    ? 'w-9 h-9 bg-slate-900 rounded-xl flex items-center justify-center text-white shadow-premium'
                    : 'w-16 h-16 bg-slate-900 rounded-3xl flex items-center justify-center text-white shadow-premium'
                }
              >
                <Icon
                  name="BrainCircuit"
                  className={embeddedMode ? 'h-5 w-5 text-emerald-400' : 'h-10 w-10 text-emerald-400'}
                />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <h1
                    className={
                      embeddedMode
                        ? 'text-lg font-black text-slate-900 tracking-tighter uppercase'
                        : 'text-4xl font-black text-slate-900 tracking-tighter uppercase'
                    }
                  >
                    {t('ai_crop_advisor_title')}
                  </h1>
                  <span className="px-2 py-0.5 bg-emerald-600 text-[9px] font-black text-white rounded-full tracking-[0.2em] shadow-glow">
                    SMART CORE ACTIVE
                  </span>
                </div>
                {!embeddedMode && (
                  <p className="text-slate-400 font-black tracking-[0.2em] uppercase text-xs italic">
                    "To a farmer, the land is everything."
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {!embeddedMode && (
                <div className="flex flex-col items-end mr-6 pr-6 border-r border-slate-100">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    System Optimization
                  </span>
                  <span className="text-sm font-black text-emerald-600 uppercase">
                    99.8% Efficient
                  </span>
                </div>
              )}
              <button
                onClick={generatePDF}
                className={
                  embeddedMode
                    ? 'group bg-slate-900 text-white px-4 py-2 rounded-xl flex items-center space-x-2 hover:bg-black transition-all shadow-sm'
                    : 'group bg-slate-900 text-white px-8 py-4 rounded-[2rem] flex items-center space-x-4 hover:bg-black transition-all hover:scale-[1.02] shadow-premium'
                }
              >
                <Icon
                  name="Download"
                  className={embeddedMode ? 'h-4 w-4 text-emerald-400' : 'h-5 w-5 text-emerald-400'}
                />
                <span className="font-black text-xs uppercase tracking-widest leading-none">
                  {t('download_report')}
                </span>
              </button>
              <div className="flex items-center space-x-2">
                <button
                  onClick={saveCurrentAdvice}
                  className={
                    embeddedMode
                      ? 'bg-white border border-emerald-100 text-slate-900 px-3 py-2 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-50 transition-all shadow-sm'
                      : 'bg-white border border-emerald-100 text-slate-900 px-6 py-4 rounded-[2rem] font-black text-xs uppercase tracking-widest hover:bg-emerald-50 transition-all shadow-sm'
                  }
                >
                  Sync Agri Data
                </button>
                <button
                  onClick={() => setShowSavedModal(true)}
                  className={
                    embeddedMode
                      ? 'px-2 py-2 rounded-full bg-slate-100 text-slate-400 hover:text-slate-900 transition-all'
                      : 'px-4 py-4 rounded-full bg-slate-100 text-slate-400 hover:text-slate-900 transition-all'
                  }
                >
                  <Icon name="History" className={embeddedMode ? 'h-4 w-4' : 'h-6 w-6'} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
          {/* Registered Planted Crop / Land Sector Card */}
          <div className="relative group rounded-[2.5rem] overflow-hidden shadow-premium">
            <div className="absolute inset-0 bg-slate-900 transition-colors duration-1000 group-hover:bg-black"></div>
            <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-600/10 rounded-full blur-[100px] -mr-32 -mt-32 pointer-events-none"></div>

            <div className="relative p-6 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-emerald-600/20 rounded-2xl flex items-center justify-center border border-emerald-500/20 text-2xl">
                    {activeProfile.icon}
                  </div>
                  <div>
                    <h2 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase">
                      {lands.length > 0 ? 'Registered Planted Crop Sector' : 'Select Your Planted Crop'}
                    </h2>
                    <p className="text-xs text-emerald-300/80 font-medium">
                      {lands.length > 0
                        ? `Tailored step-by-step plan based on your registered field & sowing date`
                        : `Choose a crop below (or register your land in My Land for automatic tracking)`}
                    </p>
                  </div>
                </div>

                {lands.length > 0 ? (
                  <div className="bg-white/10 backdrop-blur-3xl rounded-2xl p-2 flex items-center gap-3 pl-4 border border-white/10">
                    <label className="text-[10px] font-black text-emerald-400 uppercase tracking-widest whitespace-nowrap">
                      Registered Field:
                    </label>
                    <select
                      value={selectedLandIndex}
                      onChange={(e) => setSelectedLandIndex(parseInt(e.target.value, 10))}
                      className="bg-slate-900 text-white px-4 py-2 rounded-xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-xs uppercase"
                    >
                      {lands.map((land: any, index: number) => (
                        <option key={land.id || index} value={index}>
                          {land.name || land.location || `Sector ${index + 1}`} ({land.crop})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="bg-white/10 backdrop-blur-3xl rounded-2xl p-2 flex items-center gap-3 pl-4 border border-white/10">
                    <label className="text-[10px] font-black text-emerald-400 uppercase tracking-widest whitespace-nowrap">
                      Crop:
                    </label>
                    <select
                      value={selectedCrop}
                      onChange={(e) => setSelectedCrop(e.target.value)}
                      className="bg-slate-900 text-white px-4 py-2 rounded-xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-xs uppercase"
                    >
                      {SUPPORTED_CROPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.icon} {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {activeLand && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
                  {[
                    {
                      label: 'Field Name',
                      val: activeLand.name || activeLand.location || 'Unknown',
                      icon: 'Fingerprint',
                    },
                    {
                      label: 'Planted Crop',
                      val: `${activeProfile.icon} ${activeLand.crop || activeProfile.name}`,
                      icon: 'Sprout',
                    },
                    {
                      label: 'Planted Date',
                      val:
                        activeLand.plantedDate && activeLand.plantedDate !== 'Not planted'
                          ? new Date(activeLand.plantedDate).toLocaleDateString('en-IN')
                          : 'Not set',
                      icon: 'Calendar',
                    },
                    {
                      label: 'Crop Age',
                      val:
                        cropTimeline.daysSincePlanting !== null
                          ? `Day ${cropTimeline.daysSincePlanting} / ${activeProfile.totalDays}`
                          : `${selectedStage.toUpperCase()}`,
                      icon: 'Clock',
                    },
                    {
                      label: 'Soil & Water',
                      val: `${activeLand.soilType || 'Loam'} · ${activeLand.irrigationType || 'Drip'}`,
                      icon: 'Droplets',
                    },
                    {
                      label: 'Area',
                      val: `${activeLand.acreage || activeLand.area || '1'} AC`,
                      icon: 'Maximize',
                    },
                  ].map((item, i) => (
                    <div
                      key={i}
                      className="bg-white/5 backdrop-blur-xl rounded-2xl p-4 border border-white/10 hover:bg-white/10 transition-colors"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Icon name={item.icon as any} className="h-3 w-3 text-emerald-500" />
                        <p className="text-emerald-100/50 text-[9px] font-black uppercase tracking-widest">
                          {item.label}
                        </p>
                      </div>
                      <p className="font-black text-white text-sm md:text-base truncate">{item.val}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Crop Cycle Progress Bar */}
              <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    Growth Progress · {activeProfile.name} ({cropTimeline.currentStage} stage)
                  </span>
                  <span className="text-xs font-black text-white">
                    {cropTimeline.daysRemaining !== null
                      ? `${cropTimeline.progressPercent}% Complete · ~${cropTimeline.daysRemaining} days to harvest`
                      : `${cropTimeline.progressPercent}% Cycle Progress`}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-green-300 rounded-full transition-all duration-500"
                    style={{ width: `${cropTimeline.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* STEP-BY-STEP FARMER CARE ROADMAP FOR REGISTERED PLANT */}
          <div className="bg-white rounded-[2.5rem] shadow-premium p-6 md:p-8 border border-emerald-100">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-2">
                  <span>🩺 AI Crop Doctor · Registered Plant Action Guide</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
                  Step-by-Step Guide for Your {activeProfile.icon} {activeProfile.name}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Follow these steps in order from planting to harvest. Click any step to mark it done.
                </p>
              </div>
              {weatherIrrigationNote && (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 max-w-sm">
                  <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">
                    💧 Today's Live Water Advice
                  </p>
                  <p className="text-sm font-bold text-blue-900">{weatherIrrigationNote.action}</p>
                  <p className="text-xs text-blue-700 mt-0.5">{weatherIrrigationNote.recommendation}</p>
                </div>
              )}
            </div>

            {(cropTimeline.soilTip || cropTimeline.irrigationTip) && (
              <div className="grid md:grid-cols-2 gap-3 mb-6">
                {cropTimeline.soilTip && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                    🌍 {cropTimeline.soilTip}
                  </div>
                )}
                {cropTimeline.irrigationTip && (
                  <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-medium">
                    🚿 {cropTimeline.irrigationTip}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-4">
              {cropTimeline.steps.map((step) => {
                const stepKey = `${activeLand?.id || selectedCrop}-step-${step.stepNumber}`;
                const isChecked = !!completedSteps[stepKey];
                const isCurrent = step.status === 'current';
                const isDone = isChecked || step.status === 'completed';

                return (
                  <div
                    key={step.stepNumber}
                    onClick={() => toggleStepDone(step.stepNumber)}
                    className={`cursor-pointer rounded-2xl border-2 p-5 transition-all ${
                      isCurrent
                        ? 'border-emerald-500 bg-emerald-50/70 shadow-md'
                        : isDone
                          ? 'border-slate-200 bg-slate-50/80 opacity-85'
                          : 'border-slate-100 bg-white hover:border-emerald-200'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : isCurrent
                              ? 'bg-emerald-600 text-white ring-4 ring-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isDone ? '✓' : step.stepNumber}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-black text-slate-900 text-base">
                            Step {step.stepNumber}: {step.title}
                          </h3>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200/70 text-slate-700">
                            {step.timing}
                          </span>
                          {isCurrent && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-600 text-white">
                              Do This Now
                            </span>
                          )}
                          {!isCurrent && isDone && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-green-100 text-green-700">
                              Completed
                            </span>
                          )}
                          {!isCurrent && !isDone && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-700">
                              Upcoming
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">{step.action}</p>
                        <p className="text-xs text-emerald-700 font-semibold mt-2">
                          💡 Tip: {step.tip}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Weather Interface */}
            <div className="lg:col-span-2 bg-white rounded-[2.5rem] shadow-premium p-8 border border-slate-50 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <Icon name="Activity" className="w-40 h-40" />
              </div>
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tighter uppercase mb-2">
                    Meteorological Intelligence
                  </h2>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
                    <Icon name="Wifi" className="h-3 w-3 text-emerald-500" />
                    Real-time Synchronization: Optimal
                  </p>
                </div>
                <button
                  type="button"
                  className="bg-emerald-50 text-emerald-700 px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100 hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                >
                  LIVE FEED
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                {[
                  {
                    label: 'Temperature',
                    val: liveWeather.temp,
                    sub: '',
                    icon: 'Thermometer',
                    color: 'rose',
                  },
                  {
                    label: 'Atmosphere',
                    val: liveWeather.humidity,
                    sub: '',
                    icon: 'Droplets',
                    color: 'blue',
                  },
                  {
                    label: 'Precipitation',
                    val: liveWeather.forecast.split(' ')[0],
                    sub: '',
                    icon: 'CloudRain',
                    color: 'slate',
                  },
                  {
                    label: 'Kinetic Flow',
                    val: liveWeather.windNumber,
                    sub: liveWeather.windUnit,
                    icon: 'Wind',
                    color: 'emerald',
                  },
                ].map((stat, i) => (
                  <div
                    key={i}
                    className="relative group/stat bg-slate-50 rounded-[2rem] p-6 hover:bg-white hover:shadow-2xl transition-all duration-500 border border-transparent hover:border-emerald-50 overflow-hidden"
                  >
                    <div
                      className={`bg-${stat.color}-500/10 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-5 group-hover/stat:rotate-6 transition-transform`}
                    >
                      <Icon name={stat.icon as any} className={`h-7 w-7 text-${stat.color}-500`} />
                    </div>
                    <p className="text-3xl xl:text-4xl font-black text-slate-900 mb-1 tracking-tight whitespace-nowrap">
                      {stat.val}
                      {stat.sub && (
                        <span className="text-sm font-bold text-slate-500 ml-1">{stat.sub}</span>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-8 p-6 bg-slate-900 rounded-[2rem] relative overflow-hidden group/alert">
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/20 to-transparent pointer-events-none" />
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center space-x-5">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center border border-white/20">
                      <Icon name="Waves" className="h-7 w-7 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-emerald-400 text-[10px] font-black uppercase tracking-widest mb-1">
                        Hydraulic Metric
                      </p>
                      <h3 className="text-xl font-black text-white">
                        Soil Moisture:{' '}
                        <span className="text-emerald-400">{liveWeather.moisture}</span>
                      </h3>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-emerald-400/60 text-[9px] font-black uppercase tracking-widest mb-1">
                      Status Protocol
                    </p>
                    <p className="text-white font-bold opacity-80 italic">
                      Predictive Alignment Active
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Growth Stage Selection */}
            <div className="bg-white rounded-[2.5rem] shadow-premium p-8 border border-slate-50">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">
                  {t('select_stage')}
                </h2>
                <span className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center scale-75">
                  <span className="w-3 h-3 rounded-full bg-emerald-600 animate-ping" />
                </span>
              </div>

              <div className="space-y-3">
                {stages.map((stage) => (
                  <button
                    key={stage.id}
                    onClick={() => setSelectedStage(stage.id)}
                    className={`w-full p-5 rounded-[1.5rem] border-2 text-left transition-all duration-300 flex items-center gap-4 group relative overflow-hidden ${
                      selectedStage === stage.id
                        ? 'border-emerald-600 bg-emerald-50 shadow-lg translate-x-1'
                        : 'border-slate-50 bg-slate-50/50 hover:bg-white hover:border-emerald-100'
                    }`}
                  >
                    {selectedStage === stage.id && (
                      <div className="absolute left-0 top-0 w-1.5 h-full bg-emerald-600" />
                    )}
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-transform duration-300 ${
                        selectedStage === stage.id
                          ? 'bg-white shadow-sm rotate-6'
                          : 'bg-white group-hover:scale-110'
                      }`}
                    >
                      {stage.icon}
                    </div>
                    <div className="flex-1">
                      <h3
                        className={`font-black uppercase tracking-tighter text-sm mb-1 ${
                          selectedStage === stage.id ? 'text-emerald-900' : 'text-slate-700'
                        }`}
                      >
                        {stage.name}
                      </h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-none">
                        {stage.description}
                      </p>
                    </div>
                    {selectedStage === stage.id && (
                      <Icon name="CheckCircle" className="h-6 w-6 text-emerald-600 shrink-0" />
                    )}
                  </button>
                ))}
              </div>

              <div className="mt-6 p-5 bg-amber-50 rounded-2xl border border-amber-100">
                <p className="text-[10px] text-amber-800 font-black uppercase tracking-[0.2em] flex items-center gap-2">
                  <Icon name="Info" className="h-4 w-4 shrink-0" />
                  Neural Auto-Detection Integrated
                </p>
              </div>
            </div>
          </div>

          {/* Action Hub - Stage Specific Detail Cards */}
          <div className="space-y-8">
            {(() => {
              const stage = stages.find((s) => s.id === selectedStage);
              return (
                <div
                  className={`bg-gradient-to-r ${priorityStyle.bg} rounded-[2rem] p-8 text-white relative overflow-hidden shadow-xl`}
                >
                  <div className="absolute right-0 top-0 opacity-10 p-6">
                    <Icon name="ClipboardList" className="w-32 h-32" />
                  </div>
                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                      <span className="text-2xl">{activeProfile.icon}</span>
                      <span className="font-black text-lg uppercase tracking-tight">
                        {activeProfile.name}
                      </span>
                      <span className="text-white/50">·</span>
                      <span className="text-sm font-bold opacity-80">
                        {stage?.icon} {stage?.name} Stage
                      </span>
                      <span
                        className={`ml-auto px-3 py-1 rounded-full text-xs font-black ${priorityStyle.badge}`}
                      >
                        {priorityStyle.label}
                      </span>
                    </div>
                    <h3 className="font-black text-xl mb-1 leading-snug">
                      📋 Today's Action Plan
                    </h3>
                    <p className="text-white/90 text-sm font-medium leading-relaxed">
                      {currentAdvice.bestPractices}
                    </p>
                  </div>
                </div>
              );
            })()}

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="bg-white rounded-[2.5rem] shadow-premium p-8 border border-slate-50 relative group hover:-translate-y-2 transition-all duration-500">
                <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                  <Icon name="Droplet" className="h-7 w-7 text-blue-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-4">
                  Hydration Protocol
                </h3>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 min-h-[140px]">
                  <p className="text-slate-600 text-base font-medium leading-relaxed italic">
                    "{currentAdvice.irrigation}"
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    Priority Status: Optimal
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-[2.5rem] shadow-premium p-8 border border-slate-50 relative group hover:-translate-y-2 transition-all duration-500">
                <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                  <Icon name="Leaf" className="h-7 w-7 text-emerald-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-4">
                  Nutrient Strategy
                </h3>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 min-h-[140px]">
                  <p className="text-slate-600 text-base font-medium leading-relaxed italic">
                    "{currentAdvice.fertilizer}"
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    Chemical Alignment: Verified
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-[2.5rem] shadow-premium p-8 border border-slate-50 relative group hover:-translate-y-2 transition-all duration-500">
                <div className="w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                  <Icon name="ShieldAlert" className="h-7 w-7 text-amber-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-4">
                  Bio-Guard HUD
                </h3>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 min-h-[140px]">
                  <p className="text-slate-600 text-base font-medium leading-relaxed italic">
                    "{currentAdvice.pestControl}"
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    Threat Vector: Isolated
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-[2.5rem] shadow-premium p-8 border border-slate-50 relative group hover:-translate-y-2 transition-all duration-500">
                <div className="w-14 h-14 bg-violet-500/10 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                  <Icon name="BookOpen" className="h-7 w-7 text-violet-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-4">
                  Best Practices
                </h3>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 min-h-[140px]">
                  <p className="text-slate-600 text-base font-medium leading-relaxed italic">
                    "{currentAdvice.bestPractices}"
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-violet-500" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    Field Protocol: Active
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-[2.5rem] shadow-premium p-8 border border-slate-50 relative group hover:-translate-y-2 transition-all duration-500">
                <div className="w-14 h-14 bg-sky-500/10 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                  <Icon name="CloudSun" className="h-7 w-7 text-sky-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tighter uppercase mb-4">
                  Weather Advisory
                </h3>
                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 min-h-[140px]">
                  <p className="text-slate-600 text-base font-medium leading-relaxed italic">
                    "{currentAdvice.weatherAdvice}"
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-sky-500" />
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                    Forecast: Synced
                  </span>
                </div>
              </div>

              <div className="bg-slate-900 rounded-[2.5rem] shadow-premium p-8 border border-slate-800 relative group hover:-translate-y-2 transition-all duration-500 overflow-hidden">
                <div className="absolute top-0 right-0 p-6 opacity-10">
                  <Icon name="Lightbulb" className="w-24 h-24 text-amber-400" />
                </div>
                <div className="w-14 h-14 bg-amber-400/20 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
                  <Icon name="Zap" className="h-7 w-7 text-amber-400" />
                </div>
                <h3 className="text-2xl font-black text-white tracking-tighter uppercase mb-4">
                  Quick Tips
                </h3>
                <ul className="space-y-3">
                  {[
                    '🌡️ Monitor temperature daily',
                    '💧 Check soil moisture every morning',
                    '🔍 Inspect leaves for pests weekly',
                    '📓 Maintain a crop diary',
                  ].map((tip, i) => (
                    <li
                      key={i}
                      className="text-slate-300 text-sm font-medium leading-relaxed flex items-start gap-2"
                    >
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    General Agri Guidelines
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* AI Bot Launcher */}
      {!embeddedMode && (
        <div className="fixed bottom-10 right-10 z-50">
          <AIChatLauncher
            initialContext={`Crop=${selectedCrop}, Stage=${selectedStage}, Weather=${liveWeather.temp}`}
            positionClassName="relative"
          />
        </div>
      )}

      {/* Saved Advice Modal */}
      <AnimatePresence>
        {showSavedModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-3xl flex items-center justify-center z-[100] p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[3rem] p-10 max-w-3xl w-full shadow-supreme border border-white relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-8 relative z-10">
                <div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">
                    AgriSmart Record Hub
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    Saved Intelligence Logs
                  </p>
                </div>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => {
                      localStorage.removeItem('savedAdvice');
                      refreshSaved();
                      toast.success('Neural logs wiped.');
                    }}
                    className="text-[10px] font-black text-rose-600 uppercase tracking-widest hover:underline"
                  >
                    Wipe Logs
                  </button>
                  <button
                    onClick={() => setShowSavedModal(false)}
                    className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-900 transition-all hover:bg-slate-200"
                  >
                    <Icon name="X" className="h-6 w-6" />
                  </button>
                </div>
              </div>

              <div className="space-y-4 max-h-[50vh] overflow-y-auto custom-scrollbar pr-4 relative z-10">
                {savedItems.length === 0 ? (
                  <div className="text-center py-20 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
                    <Icon name="Database" className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                    <p className="text-slate-400 font-black uppercase tracking-widest text-xs">
                      No records found in neural sector
                    </p>
                  </div>
                ) : (
                  savedItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-50 rounded-[2rem] p-6 border border-slate-100 group hover:bg-white hover:shadow-xl transition-all"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white">
                            <Icon name="Zap" className="h-6 w-6" />
                          </div>
                          <div>
                            <h4 className="font-black text-slate-900 uppercase text-lg tracking-tight mb-1">
                              {item.crop}{' '}
                              <span className="text-emerald-600">Smart Insight</span>
                            </h4>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                              Stage Alignment: {item.stage}
                            </p>
                          </div>
                        </div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                          {new Date(item.savedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <p className="text-slate-600 font-medium italic opacity-80 border-t border-slate-100 pt-3 mt-3">
                        "{item.advice?.irrigation?.substring(0, 100)}..."
                      </p>
                      <button
                        onClick={() => {
                          const arr = savedItems.filter((s) => s.id !== item.id);
                          localStorage.setItem('savedAdvice', JSON.stringify(arr));
                          setSavedItems(arr);
                          toast.success('Record purged.');
                        }}
                        className="mt-4 text-[9px] font-black text-rose-600 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Purge Record
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AICropAdvisor;
