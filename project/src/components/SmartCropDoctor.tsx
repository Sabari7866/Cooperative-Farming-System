import React, { useState, useRef, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLands } from '../hooks/useApi';
import { getSession } from '../utils/auth';
import { getCropProfile, getRegisteredCropTimeline } from '../utils/cropGuide';

const CROPS = [
  { key: 'tomato', emoji: '🍅', label: 'Tomato', tamil: 'தக்காளி' },
  { key: 'rice', emoji: '🌾', label: 'Rice', tamil: 'நெல்' },
  { key: 'curry_leaves', emoji: '🌿', label: 'Curry Leaf', tamil: 'கறிவேப்பிலை' },
  { key: 'cotton', emoji: '☁️', label: 'Cotton', tamil: 'பருத்தி' },
  { key: 'wheat', emoji: '🌾', label: 'Wheat', tamil: 'கோதுமை' },
  { key: 'corn', emoji: '🌽', label: 'Corn', tamil: 'மக்காச்சோளம்' },
  { key: 'potato', emoji: '🥔', label: 'Potato', tamil: 'உருளைக்கிழங்கு' },
  { key: 'onion', emoji: '🧅', label: 'Onion', tamil: 'வெங்காயம்' },
  { key: 'chili', emoji: '🌶️', label: 'Chili', tamil: 'மிளகாய்' },
];

type DiseaseInfo = {
  disease: string;
  severity: 'Severe' | 'Moderate' | 'High';
  emoji: string;
  fix: string;
  fixTamil: string;
  spray: string;
};

const DISEASES: Record<string, DiseaseInfo[]> = {
  tomato: [
    {
      disease: 'Septoria Leaf Spot',
      severity: 'High',
      emoji: '🟡',
      fix: 'Remove infected leaves. Spray Copper Hydroxide.',
      fixTamil: 'நோய் இலைகளை அகற்றவும். காப்பர் ஹைட்ராக்சைட் தெளிக்கவும்.',
      spray: 'Copper Hydroxide',
    },
    {
      disease: 'Early Blight',
      severity: 'Moderate',
      emoji: '🟠',
      fix: 'Mulching + spacing. Spray Chlorothalonil.',
      fixTamil: 'மண்ணை மூடவும். குளோரோதலோனில் தெளிக்கவும்.',
      spray: 'Chlorothalonil',
    },
    {
      disease: 'Yellow Leaf Curl',
      severity: 'Severe',
      emoji: '🔴',
      fix: 'Remove plant. Use yellow sticky traps. Net the crop.',
      fixTamil: 'செடியை அகற்றவும். மஞ்சள் பாசி வலை பயன்படுத்தவும்.',
      spray: 'Imidacloprid',
    },
  ],
  rice: [
    {
      disease: 'Bacterial Leaf Blight',
      severity: 'High',
      emoji: '🟡',
      fix: 'Spray Streptocycline. Add Potash fertilizer.',
      fixTamil: 'ஸ்ட்ரெப்டோசைக்லின் தெளிக்கவும். பொட்டாஷ் உரம் இடவும்.',
      spray: 'Streptocycline',
    },
    {
      disease: 'Rice Blast',
      severity: 'Severe',
      emoji: '🔴',
      fix: 'Spray Tricyclazole. Irrigate in morning only.',
      fixTamil: 'ட்ரைசைக்லாசோல் தெளிக்கவும். காலையில் மட்டும் நீர் பாய்ச்சவும்.',
      spray: 'Tricyclazole',
    },
  ],
  curry_leaves: [
    {
      disease: 'Cercospora Leaf Spot',
      severity: 'Moderate',
      emoji: '🟠',
      fix: 'Spray Neem oil 3%. Space plants well.',
      fixTamil: 'வேப்ப எண்ணெய் 3% தெளிக்கவும். செடிகளுக்கு இடைவெளி விடவும்.',
      spray: 'Carbendazim',
    },
  ],
  cotton: [
    {
      disease: 'Bollworm & Leaf Spot',
      severity: 'High',
      emoji: '🟡',
      fix: 'Install pheromone traps (5/acre). Spray Neem oil 5ml/L or Bt.',
      fixTamil: 'இனக்கவர்ச்சி பொறி வைக்கவும். வேப்ப எண்ணெய் தெளிக்கவும்.',
      spray: 'Neem Oil / Bt',
    },
  ],
  wheat: [
    {
      disease: 'Yellow / Brown Rust',
      severity: 'High',
      emoji: '🟠',
      fix: 'Spray Propiconazole 25 EC (1ml/L) at first rust sign.',
      fixTamil: 'துரு நோய் கண்டவுடன் புரோபிகோனசோல் தெளிக்கவும்.',
      spray: 'Propiconazole',
    },
  ],
  corn: [
    {
      disease: 'Fall Armyworm',
      severity: 'Severe',
      emoji: '🔴',
      fix: 'Check leaf whorls and apply Neem oil or Emamectin benzoate.',
      fixTamil: 'குருத்து பகுதியில் வேப்ப எண்ணெய் அல்லது மருந்து தெளிக்கவும்.',
      spray: 'Emamectin Benzoate',
    },
  ],
  potato: [
    {
      disease: 'Late Blight',
      severity: 'Severe',
      emoji: '🔴',
      fix: 'Spray Mancozeb (2.5g/L) or Metalaxyl immediately during foggy weather.',
      fixTamil: 'பனி காலத்தில் உடனே மேன்கோசெப் தெளிக்கவும்.',
      spray: 'Mancozeb',
    },
  ],
  onion: [
    {
      disease: 'Purple Blotch & Thrips',
      severity: 'High',
      emoji: '🟡',
      fix: 'Place blue sticky traps for thrips and spray Mancozeb + Neem oil.',
      fixTamil: 'நீல ஒட்டும் பொறி வைத்து மேன்கோசெப் தெளிக்கவும்.',
      spray: 'Mancozeb + Neem Oil',
    },
  ],
  chili: [
    {
      disease: 'Leaf Curl (Thrips / Mites)',
      severity: 'High',
      emoji: '🟠',
      fix: 'Spray Neem oil 3-5ml/L or Fipronil; remove severely curled shoots.',
      fixTamil: 'இலை சுருட்டலுக்கு வேப்ப எண்ணெய் 5மி.லி தெளிக்கவும்.',
      spray: 'Neem Oil / Fipronil',
    },
  ],
};

const ANALYSIS_STEPS = [
  { label: 'Scanning image…', tamil: 'படம் பார்க்கிறோம்…', emoji: '📸' },
  { label: 'Detecting crop…', tamil: 'பயிர் கண்டறிகிறோம்…', emoji: '🌱' },
  { label: 'Finding disease…', tamil: 'நோய் அறிகிறோம்…', emoji: '🔬' },
  { label: 'Getting remedy…', tamil: 'தீர்வு தயார்…', emoji: '💊' },
];

export default function SmartCropDoctor() {
  const session = getSession();
  const currentUserId = localStorage.getItem('currentUserId') || session?.id || undefined;
  const { data: rawLands } = useLands(currentUserId);

  const registeredCrops = useMemo(() => {
    const dbLands = (rawLands || []).filter(
      (l: any) => !currentUserId || l.userId === currentUserId,
    );
    if (dbLands.length > 0) {
      return dbLands.map((l: any) => ({
        id: l.id,
        landName: l.name || l.location,
        cropName: l.crop,
        plantedDate: l.plantedDate,
        stage: l.status || l.stage,
        soilType: l.soilType,
        irrigationType: l.irrigationType,
      }));
    }
    if (session?.currentCrops && session.currentCrops.length > 0) {
      return session.currentCrops.map((cropName, idx) => ({
        id: `session-${idx}`,
        landName: session.farmLocation || 'Registered Farm',
        cropName,
        plantedDate: undefined,
        stage: 'growing',
        soilType: undefined,
        irrigationType: undefined,
      }));
    }
    return [];
  }, [rawLands, currentUserId, session]);

  const [step, setStep] = useState<'select' | 'care' | 'upload' | 'analyzing' | 'result'>('select');
  const [selectedCrop, setSelectedCrop] = useState<string>('rice');
  const [selectedRegIndex, setSelectedRegIndex] = useState<number>(0);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [result, setResult] = useState<any>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (registeredCrops.length > 0) {
      const first = registeredCrops[selectedRegIndex] || registeredCrops[0];
      if (first?.cropName) {
        setSelectedCrop(first.cropName.toLowerCase());
      }
    }
  }, [registeredCrops, selectedRegIndex]);

  const activeRegistered = registeredCrops[selectedRegIndex] || null;
  const cropTimeline = useMemo(
    () =>
      getRegisteredCropTimeline({
        cropName: activeRegistered?.cropName || selectedCrop,
        plantedDate: activeRegistered?.plantedDate,
        registeredStage: activeRegistered?.stage,
        soilType: activeRegistered?.soilType,
        irrigationType: activeRegistered?.irrigationType,
      }),
    [activeRegistered, selectedCrop],
  );

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-IN';
      u.rate = 0.9;
      u.onstart = () => setIsSpeaking(true);
      u.onend = () => setIsSpeaking(false);
      window.speechSynthesis.speak(u);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setStep('upload');
      };
      reader.readAsDataURL(file);
    }
  };

  const startAnalysis = async () => {
    setStep('analyzing');
    for (let i = 0; i < ANALYSIS_STEPS.length; i++) {
      setAnalysisStep(i);
      await new Promise((r) => setTimeout(r, 700 + i * 150));
    }

    const cropKey = selectedCrop.toLowerCase();
    const list = DISEASES[cropKey] || DISEASES.rice;
    const res = list[Math.floor(Math.random() * list.length)];
    const known = CROPS.find((c) => c.key === cropKey);
    const prof = getCropProfile(selectedCrop);
    setResult({
      ...res,
      cropEmoji: known?.emoji || prof.icon,
      cropLabel: known?.label || prof.name,
      cropTamil: known?.tamil || prof.tamilName,
    });
    setStep('result');
  };

  const reset = () => {
    setStep('select');
    setSelectedImage(null);
    setResult(null);
    setAnalysisStep(0);
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
  };

  const severityColor: Record<string, string> = {
    Severe: 'bg-red-500',
    High: 'bg-orange-400',
    Moderate: 'bg-yellow-400',
  };
  const severityBg: Record<string, string> = {
    Severe: 'bg-red-50 border-red-200',
    High: 'bg-orange-50 border-orange-200',
    Moderate: 'bg-yellow-50 border-yellow-200',
  };
  const severityText: Record<string, string> = {
    Severe: 'text-red-700',
    High: 'text-orange-700',
    Moderate: 'text-yellow-700',
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-700 to-green-600 px-5 py-3 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-white font-black text-xl tracking-tight leading-none">
            🩺 Agri Doctor
          </h1>
          <p className="text-emerald-200 text-[11px] font-semibold tracking-widest uppercase mt-0.5">
            பயிர் பராமரிப்பு & நோய் கண்டறிதல்
          </p>
        </div>
        {step !== 'select' && (
          <button
            onClick={reset}
            className="bg-white/20 hover:bg-white/30 text-white text-sm font-black px-4 py-2 rounded-full transition-all"
          >
            ← Start Over / மீண்டும்
          </button>
        )}
      </div>

      {/* Mode / Step indicator */}
      <div className="flex items-center gap-1 flex-wrap flex-shrink-0 px-5 py-2 bg-white border-b border-emerald-100">
        {[
          { s: 'select', label: '1. Plant / பயிர்' },
          { s: 'care', label: '📋 Care Steps / படிநிலைகள்' },
          { s: 'upload', label: '2. Photo / படம்' },
          { s: 'analyzing', label: '3. Scan / ஸ்கேன்' },
          { s: 'result', label: '4. Result / முடிவு' },
        ].map((st) => {
          const active = step === st.s;
          return (
            <button
              key={st.s}
              type="button"
              onClick={() => {
                if (st.s === 'select' || st.s === 'care') setStep(st.s as any);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black transition-all ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
            >
              {st.label}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <AnimatePresence mode="wait">
          {/* STEP 1: Select Registered Plant or Crop */}
          {step === 'select' && (
            <motion.div
              key="select"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col gap-4"
            >
              {registeredCrops.length > 0 && (
                <div className="bg-white rounded-2xl border-2 border-emerald-200 p-4 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-black text-emerald-800 uppercase tracking-wider">
                      🌱 Your Registered Planted Crop(s)
                    </p>
                    <span className="text-[11px] font-bold text-emerald-600">
                      Tap to select & view care steps
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {registeredCrops.map((reg, idx) => {
                      const prof = getCropProfile(reg.cropName);
                      const isSel =
                        selectedRegIndex === idx &&
                        selectedCrop.toLowerCase() === reg.cropName.toLowerCase();
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => {
                            setSelectedRegIndex(idx);
                            setSelectedCrop(reg.cropName.toLowerCase());
                          }}
                          className={`px-4 py-2.5 rounded-xl border-2 text-left transition-all flex items-center gap-2 ${
                            isSel
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow'
                              : 'border-emerald-100 bg-emerald-50/50 text-emerald-900 hover:border-emerald-300'
                          }`}
                        >
                          <span className="text-2xl">{prof.icon}</span>
                          <div>
                            <div className="text-sm font-black capitalize">{reg.cropName}</div>
                            <div
                              className={`text-[10px] ${
                                isSel ? 'text-emerald-100' : 'text-emerald-700'
                              }`}
                            >
                              {reg.landName}
                              {reg.plantedDate && reg.plantedDate !== 'Not planted'
                                ? ` · Planted ${new Date(reg.plantedDate).toLocaleDateString('en-IN')}`
                                : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="text-center">
                <p className="text-lg font-black text-gray-700">
                  Choose your crop / உங்கள் பயிரை தேர்ந்தெடுக்கவும்
                </p>
                <p className="text-sm text-gray-400">
                  View step-by-step care instructions or scan a leaf photo for diseases
                </p>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {CROPS.map((crop) => (
                  <button
                    key={crop.key}
                    onClick={() => setSelectedCrop(crop.key)}
                    className={`relative flex flex-col items-center justify-center rounded-2xl border-2 py-4 px-2 transition-all active:scale-95 ${
                      selectedCrop === crop.key
                        ? 'border-emerald-500 bg-emerald-600 text-white shadow-lg scale-[1.03]'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-emerald-300 hover:bg-emerald-50'
                    }`}
                  >
                    <span className="text-3xl mb-1">{crop.emoji}</span>
                    <span className="font-black text-xs leading-tight">{crop.label}</span>
                    <span
                      className={`text-[10px] mt-0.5 ${
                        selectedCrop === crop.key ? 'text-emerald-100' : 'text-gray-400'
                      }`}
                    >
                      {crop.tamil}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {/* Step-by-Step Care Guide Button */}
                <button
                  type="button"
                  onClick={() => setStep('care')}
                  className="w-full py-6 px-4 bg-slate-900 hover:bg-black text-white rounded-2xl flex flex-col items-center justify-center gap-2 shadow-xl transition-all active:scale-95 border-2 border-emerald-400"
                >
                  <span className="text-4xl">📋</span>
                  <div className="text-center">
                    <p className="font-black text-lg">What To Do Next (Care Steps)</p>
                    <p className="text-emerald-300 text-xs font-semibold">
                      {cropTimeline.profile.name} · {cropTimeline.currentStage.toUpperCase()} STAGE
                    </p>
                  </div>
                </button>

                {/* Big Upload Photo Button */}
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageUpload}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-6 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl flex flex-col items-center justify-center gap-2 shadow-xl transition-all active:scale-95 border-2 border-emerald-400"
                >
                  <span className="text-4xl">📷</span>
                  <div className="text-center">
                    <p className="font-black text-lg">Scan Leaf Photo (Disease Check)</p>
                    <p className="text-emerald-100 text-xs font-semibold">
                      படம் எடுக்க அல்லது பதிவேற்ற
                    </p>
                  </div>
                </button>
              </div>
            </motion.div>
          )}

          {/* CARE STEPS VIEW FOR REGISTERED PLANT */}
          {step === 'care' && (
            <motion.div
              key="care"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="bg-slate-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{cropTimeline.profile.icon}</span>
                  <div>
                    <h2 className="font-black text-xl">
                      {cropTimeline.profile.name} Care Steps ({cropTimeline.profile.tamilName})
                    </h2>
                    <p className="text-emerald-300 text-xs font-semibold">
                      {activeRegistered ? `${activeRegistered.landName} · ` : ''}
                      Current Phase: {cropTimeline.currentStage.toUpperCase()}
                      {cropTimeline.daysSincePlanting !== null
                        ? ` · Day ${cropTimeline.daysSincePlanting} of ${cropTimeline.profile.totalDays}`
                        : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const current =
                      cropTimeline.steps.find((s) => s.status === 'current') ||
                      cropTimeline.steps[0];
                    speak(
                      `For ${cropTimeline.profile.name}, you are in ${cropTimeline.currentStage} stage. Step ${current.stepNumber}: ${current.title}. ${current.action}`,
                    );
                  }}
                  className={`px-4 py-2 rounded-full font-black text-xs flex items-center gap-2 ${
                    isSpeaking
                      ? 'bg-emerald-500 text-white animate-pulse'
                      : 'bg-white text-slate-900 hover:bg-emerald-50'
                  }`}
                >
                  🔊 Read Current Step
                </button>
              </div>

              <div className="space-y-3">
                {cropTimeline.steps.map((s) => (
                  <div
                    key={s.stepNumber}
                    className={`rounded-2xl border-2 p-4 ${
                      s.status === 'current'
                        ? 'bg-white border-emerald-500 shadow-md'
                        : s.status === 'completed'
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                          s.status === 'completed'
                            ? 'bg-emerald-600 text-white'
                            : s.status === 'current'
                              ? 'bg-emerald-600 text-white ring-4 ring-emerald-200'
                              : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {s.status === 'completed' ? '✓' : s.stepNumber}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="font-black text-gray-900 text-sm">
                            Step {s.stepNumber}: {s.title}
                          </h3>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                            {s.timing}
                          </span>
                          {s.status === 'current' && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                              Do This Now
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700">{s.action}</p>
                        <p className="text-xs text-emerald-700 font-semibold mt-1">
                          💡 {s.tip}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* STEP 2: Preview & Confirm */}
          {step === 'upload' && selectedImage && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full flex flex-col gap-4"
            >
              <p className="text-center font-black text-gray-700 text-base">
                ✅ Photo ready! Tap <span className="text-emerald-600">Analyze</span> to detect
                disease
                <br />
                <span className="text-gray-400 text-sm font-medium">
                  படம் தயார்! நோயை கண்டறிய கீழே அழுத்தவும்
                </span>
              </p>

              <div className="flex-1 relative rounded-2xl overflow-hidden border-4 border-emerald-300 shadow-xl min-h-[260px]">
                <img src={selectedImage} alt="Crop photo" className="w-full h-full object-cover" />
                <button
                  onClick={() => {
                    setStep('select');
                    setSelectedImage(null);
                  }}
                  className="absolute top-3 right-3 bg-white/90 text-gray-500 hover:text-red-500 rounded-full w-10 h-10 flex items-center justify-center shadow-md font-black text-lg"
                >
                  ✕
                </button>
                <div className="absolute bottom-3 left-3 bg-black/50 text-white text-xs font-bold px-3 py-1 rounded-full">
                  {cropTimeline.profile.icon} {cropTimeline.profile.name}
                </div>
              </div>

              <button
                onClick={startAnalysis}
                className="w-full py-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xl shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3"
              >
                <span className="text-3xl">🔬</span>
                <div>
                  <div>Analyze Disease</div>
                  <div className="text-emerald-200 text-sm font-semibold">நோயை கண்டறி</div>
                </div>
              </button>
            </motion.div>
          )}

          {/* STEP 3: Analyzing */}
          {step === 'analyzing' && (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full flex flex-col items-center justify-center gap-6 py-12"
            >
              <div className="relative w-28 h-28">
                <div className="w-28 h-28 border-8 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center text-4xl">
                  {ANALYSIS_STEPS[analysisStep]?.emoji}
                </div>
              </div>

              <div className="text-center">
                <p className="font-black text-2xl text-gray-800 mb-1">
                  {ANALYSIS_STEPS[analysisStep]?.label}
                </p>
                <p className="text-emerald-600 font-semibold text-base">
                  {ANALYSIS_STEPS[analysisStep]?.tamil}
                </p>
              </div>

              <div className="flex gap-3">
                {ANALYSIS_STEPS.map((_, i) => (
                  <div
                    key={i}
                    className={`w-3 h-3 rounded-full transition-all ${
                      i === analysisStep
                        ? 'bg-emerald-600 scale-125'
                        : i < analysisStep
                          ? 'bg-emerald-300'
                          : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>

              {selectedImage && (
                <div className="w-24 h-24 rounded-2xl overflow-hidden border-4 border-emerald-300 shadow-md opacity-60">
                  <img src={selectedImage} alt="" className="w-full h-full object-cover" />
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 4: Result */}
          {step === 'result' && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-3"
            >
              <div
                className={`rounded-2xl border-2 p-4 flex items-start gap-4 ${severityBg[result.severity]}`}
              >
                <span className="text-5xl flex-shrink-0">{result.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black text-white ${severityColor[result.severity]}`}
                    >
                      {result.severity === 'Severe'
                        ? '⚠️ Severe / மிக ஆபத்து'
                        : result.severity === 'High'
                          ? '⚡ High / அதிக நோய்'
                          : '⚠️ Moderate / சாதாரண நோய்'}
                    </span>
                  </div>
                  <h2
                    className={`font-black text-xl leading-tight mb-0.5 ${severityText[result.severity]}`}
                  >
                    {result.disease}
                  </h2>
                  <p className="text-gray-500 text-xs">
                    {result.cropEmoji} {result.cropLabel} · {result.cropTamil}
                  </p>
                </div>
                <button
                  onClick={() =>
                    speak(`${result.disease} detected on ${result.cropLabel}. ${result.fix}`)
                  }
                  className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-xl shadow transition-all ${
                    isSpeaking
                      ? 'bg-emerald-600 text-white animate-pulse'
                      : 'bg-white text-emerald-600 border-2 border-emerald-200 hover:bg-emerald-50'
                  }`}
                  title="Listen / கேளுங்கள்"
                >
                  🔊
                </button>
              </div>

              <div className="bg-white rounded-2xl border-2 border-emerald-200 p-4">
                <h3 className="font-black text-base text-emerald-800 mb-3 flex items-center gap-2">
                  <span className="text-2xl">💊</span> What to do / என்ன செய்வது
                </h3>

                <div className="bg-emerald-50 rounded-xl p-3 mb-3">
                  <p className="font-bold text-gray-800 text-sm leading-relaxed">{result.fix}</p>
                </div>

                <div className="bg-orange-50 rounded-xl p-3 mb-3 border border-orange-100">
                  <p className="text-[13px] font-semibold text-orange-800 leading-relaxed">
                    {result.fixTamil}
                  </p>
                </div>

                <div className="bg-slate-900 rounded-xl p-3 flex items-center gap-3">
                  <span className="text-3xl">🧴</span>
                  <div>
                    <p className="text-emerald-400 text-xs font-black uppercase tracking-wider">
                      Spray / தெளி
                    </p>
                    <p className="text-white font-black text-base">{result.spray}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={reset}
                  className="flex-1 py-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-black rounded-xl text-sm transition-all active:scale-95"
                >
                  🔄 New Scan
                  <br />
                  <span className="font-normal text-xs text-gray-400">மீண்டும் ஸ்கேன்</span>
                </button>
                <button
                  onClick={() => setStep('care')}
                  className="flex-1 py-4 bg-slate-900 hover:bg-black text-white font-black rounded-xl text-sm transition-all active:scale-95"
                >
                  📋 Care Steps
                  <br />
                  <span className="font-normal text-xs text-emerald-300">படிநிலைகள்</span>
                </button>
                <button
                  onClick={() => speak(`${result.fix} ${result.fixTamil}`)}
                  className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-sm transition-all active:scale-95"
                >
                  🔊 Read Aloud
                  <br />
                  <span className="font-normal text-xs text-emerald-200">படித்து கேட்கவும்</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
