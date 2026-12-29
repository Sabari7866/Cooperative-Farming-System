export type GrowthStageId = 'sowing' | 'growing' | 'flowering' | 'harvest';

export interface CropStep {
  stepNumber: number;
  phase: GrowthStageId;
  title: string;
  timing: string;
  dayStart: number;
  dayEnd: number;
  action: string;
  tip: string;
}

export interface StageAdvice {
  irrigation: string;
  fertilizer: string;
  pestControl: string;
  bestPractices: string;
  weatherAdvice: string;
  priority: 'high' | 'medium' | 'low';
}

export interface CropProfile {
  id: string;
  name: string;
  icon: string;
  tamilName: string;
  season: string;
  totalDays: number;
  stages: Record<GrowthStageId, StageAdvice>;
  steps: CropStep[];
}

const CROP_PROFILES: Record<string, CropProfile> = {
  rice: {
    id: 'rice',
    name: 'Rice',
    icon: '🌾',
    tamilName: 'நெல்',
    season: 'Kharif',
    totalDays: 120,
    stages: {
      sowing: {
        irrigation: 'Prepare puddled field with 2-3 cm standing water. Keep seedbed moist for germination.',
        fertilizer: 'Apply basal dose: 60 kg N, 30 kg P2O5, 30 kg K2O per ha with well-rotted FYM.',
        pestControl: 'Treat seeds with Carbendazim (2g/kg seed) to prevent fungal blast and sheath rot.',
        bestPractices: 'Use certified seeds, maintain 20x15 cm spacing, and level the field cleanly.',
        weatherAdvice: 'Ideal temperature 20-30°C. Avoid transplanting during heavy rainstorms.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Maintain 2-5 cm standing water or practice Alternate Wetting & Drying (AWD).',
        fertilizer: 'Apply 1st Urea top dressing (30 kg/ha) at 20-25 days after transplanting.',
        pestControl: 'Scout weekly for brown plant hopper and stem borer; spray Neem oil (5ml/L) preventively.',
        bestPractices: 'Perform hand or cono-weeding at 20 and 40 days after planting.',
        weatherAdvice: 'Ensure good sunlight for tillering; top-dress only when dry window of 24-48h exists.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Critical water stage: maintain continuous shallow flooding (3-5 cm). Never let soil crack.',
        fertilizer: 'Apply 2nd top dressing of Urea (30 kg/ha) + Potash boost at panicle initiation.',
        pestControl: 'Watch closely for neck blast; spray Tricyclazole (0.6g/L) if spots appear.',
        bestPractices: 'Avoid disturbing crop canopy during pollination and watch for lodging in strong winds.',
        weatherAdvice: 'Protect from heavy winds and stagnant water spikes; ideal 25-30°C.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Drain all field water 10-15 days before harvest for uniform grain ripening.',
        fertilizer: 'Stop all fertilizer applications at least 3 weeks prior to harvesting.',
        pestControl: 'Watch for rodents and grain bugs; inspect storage bags before filling.',
        bestPractices: 'Harvest when 80-85% panicles turn golden yellow; dry grains to 12-14% moisture.',
        weatherAdvice: 'Harvest during dry sunny mornings to avoid grain shattering and spoilage.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Seed Treatment & Nursery / Field Prep',
        timing: 'Day 0 – Day 7',
        dayStart: 0,
        dayEnd: 7,
        action: 'Soak certified rice seeds for 24h, treat with Carbendazim (2g/kg), and puddle main field with 2-3 cm standing water.',
        tip: 'Apply 2-4 tons/acre farmyard manure before final puddling.',
      },
      {
        stepNumber: 2,
        phase: 'sowing',
        title: 'Transplanting & Basal Fertilizer',
        timing: 'Day 8 – Day 20',
        dayStart: 8,
        dayEnd: 20,
        action: 'Transplant 21-day seedlings at 20x15 cm spacing (2-3 seedlings/hill) and apply basal NPK (DAP + MOP).',
        tip: 'Keep water shallow (2 cm) for the first week so roots anchor quickly.',
      },
      {
        stepNumber: 3,
        phase: 'growing',
        title: 'First Weeding & Nitrogen Top Dressing',
        timing: 'Day 21 – Day 35',
        dayStart: 21,
        dayEnd: 35,
        action: 'Remove weeds at Day 20-25 and apply 1st top dressing of Urea (30 kg/ha) along with Zinc Sulphate if leaves yellow.',
        tip: 'Drain excess water slightly before applying urea, then re-flood after 24 hours.',
      },
      {
        stepNumber: 4,
        phase: 'growing',
        title: 'Tillering Care & Pest Monitoring',
        timing: 'Day 36 – Day 55',
        dayStart: 36,
        dayEnd: 55,
        action: 'Run cono-weeder at Day 40, check base of stems for brown plant hopper, and spray Neem oil (5ml/L) if needed.',
        tip: 'Let field dry briefly (AWD) to strengthen roots and save 25% water.',
      },
      {
        stepNumber: 5,
        phase: 'flowering',
        title: 'Panicle Initiation & Blast Protection',
        timing: 'Day 56 – Day 85',
        dayStart: 56,
        dayEnd: 85,
        action: 'Maintain steady 3-5 cm water without stress, apply 2nd Urea split + MOP, and inspect leaves for blast spots.',
        tip: 'Water stress during flowering directly reduces grain filling.',
      },
      {
        stepNumber: 6,
        phase: 'harvest',
        title: 'Drainage & Harvest Readiness',
        timing: 'Day 86 – Day 120',
        dayStart: 86,
        dayEnd: 120,
        action: 'Drain field 10-14 days before harvest, cut crop when 80% grains turn golden, and dry to 12-14% moisture.',
        tip: 'Store dried paddy in clean moisture-proof sacks away from walls.',
      },
    ],
  },
  cotton: {
    id: 'cotton',
    name: 'Cotton',
    icon: '☁️',
    tamilName: 'பருத்தி',
    season: 'Kharif',
    totalDays: 165,
    stages: {
      sowing: {
        irrigation: 'Give light pre-sowing irrigation; maintain 60-70% soil moisture without waterlogging.',
        fertilizer: 'Apply basal dose of 50 kg N, 25 kg P2O5, 25 kg K2O per ha at sowing.',
        pestControl: 'Treat seeds with Imidacloprid (5g/kg) against early aphids and thrips.',
        bestPractices: 'Maintain 90x30 cm spacing on ridges/furrows; gap-fill missing hills within 10 days.',
        weatherAdvice: 'Sow when soil temperature is above 18°C and no heavy rain is forecast.',
        priority: 'medium',
      },
      growing: {
        irrigation: 'Irrigate every 12-18 days depending on rainfall; avoid standing water.',
        fertilizer: 'Apply 1st Urea top dressing (50 kg/ha) at 30-35 days after sowing.',
        pestControl: 'Install yellow sticky traps (15/acre) for whiteflies and jassids.',
        bestPractices: 'Do inter-cultivation weeding and earthing up around Day 45-60.',
        weatherAdvice: 'Warm sunny weather (25-32°C) supports strong branching.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Critical boll-formation stage: irrigate every 10-12 days to prevent square shedding.',
        fertilizer: 'Apply 2nd Urea split + 2% DAP/KNO3 foliar spray at square/flower initiation.',
        pestControl: 'Set 5 pheromone traps/acre for pink bollworm; spray Neem oil or Bt if larvae appear.',
        bestPractices: 'Avoid excessive nitrogen which attracts sucking pests and delays boll opening.',
        weatherAdvice: 'Watch high humidity periods which increase boll rot risk.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Stop irrigation 3-4 weeks prior to first picking so bolls burst cleanly.',
        fertilizer: 'No soil fertilizer needed during boll opening.',
        pestControl: 'Remove infested or unopened bolls after final picking to break pest cycle.',
        bestPractices: 'Pick only dry, fully opened fluffy bolls in clean cotton bags; separate stained lint.',
        weatherAdvice: 'Pick after morning dew evaporates for top fiber grade.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Ridge Preparation & Seed Sowing',
        timing: 'Day 0 – Day 15',
        dayStart: 0,
        dayEnd: 15,
        action: 'Prepare ridges/furrows, apply basal NPK, and sow treated seeds at 90x30 cm spacing.',
        tip: 'Gap-fill ungerminated spots by Day 10 for uniform stand.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Thinning, Weeding & 1st Nitrogen Split',
        timing: 'Day 16 – Day 45',
        dayStart: 16,
        dayEnd: 45,
        action: 'Thin to 1 healthy plant per hill, weed thoroughly, and apply 1st Urea dose around Day 30-35.',
        tip: 'Place yellow sticky traps to monitor whiteflies early.',
      },
      {
        stepNumber: 3,
        phase: 'growing',
        title: 'Earthing Up & Vegetative Protection',
        timing: 'Day 46 – Day 70',
        dayStart: 46,
        dayEnd: 70,
        action: 'Earth up soil around plant bases for support and spray Neem oil (5ml/L) if sucking pests exceed threshold.',
        tip: 'Avoid waterlogging in black soils by keeping drainage furrows open.',
      },
      {
        stepNumber: 4,
        phase: 'flowering',
        title: 'Square & Boll Formation Care',
        timing: 'Day 71 – Day 115',
        dayStart: 71,
        dayEnd: 115,
        action: 'Irrigate every 10-12 days, apply 2nd Urea split, and install 5 pheromone traps/acre for pink bollworm.',
        tip: 'Foliar spray of 1% Magnesium Sulphate prevents leaf reddening.',
      },
      {
        stepNumber: 5,
        phase: 'harvest',
        title: 'Boll Bursting & Clean Picking',
        timing: 'Day 116 – Day 165',
        dayStart: 116,
        dayEnd: 165,
        action: 'Stop irrigation, pick fully opened bolls in 2-3 clean rounds after morning dew dries, and store dry.',
        tip: 'Keep first-pick clean cotton separate from late-pick cotton for better price.',
      },
    ],
  },
  wheat: {
    id: 'wheat',
    name: 'Wheat',
    icon: '🌾',
    tamilName: 'கோதுமை',
    season: 'Rabi',
    totalDays: 125,
    stages: {
      sowing: {
        irrigation: 'Apply pre-sowing irrigation (rauni) 3-4 days before final tillage for even germination.',
        fertilizer: 'Apply 60 kg N, 30 kg P2O5, 20 kg K2O per ha at sowing.',
        pestControl: 'Treat seeds with Vitavax/Carboxin (2.5g/kg) against loose smut.',
        bestPractices: 'Sow 100-125 kg/ha in rows 20-22 cm apart at 4-5 cm depth.',
        weatherAdvice: 'Optimal sowing temperature 15-22°C after monsoon withdrawal.',
        priority: 'high',
      },
      growing: {
        irrigation: 'First critical irrigation at Crown Root Initiation (CRI) stage: 20-25 days after sowing.',
        fertilizer: 'Top-dress 65 kg Urea/ha with 1st CRI irrigation.',
        pestControl: 'Check for termites and early aphids; manage weeds between Day 25-35.',
        bestPractices: 'Do not delay CRI irrigation—root crown development decides final tiller count.',
        weatherAdvice: 'Cool weather favors strong tillering.',
        priority: 'high',
      },
      flowering: {
        irrigation: 'Irrigate at late jointing (40-45 DAS), flowering (65-70 DAS), and milking (85-90 DAS).',
        fertilizer: 'Apply 2nd Urea top dressing (65 kg/ha) around Day 40-45; spray Zinc/Sulphur if deficient.',
        pestControl: 'Monitor leaves for yellow/brown rust; apply Propiconazole (1ml/L) if rust streaks appear.',
        bestPractices: 'Avoid heavy irrigation during strong wind to prevent lodging.',
        weatherAdvice: 'Watch out for sudden heat spikes above 32°C during grain filling.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Stop irrigation at hard dough stage (about 15-20 days before harvest).',
        fertilizer: 'No fertilizer needed during ripening.',
        pestControl: 'Clean threshing floor and grain bins; use neem leaves or airtight storage.',
        bestPractices: 'Harvest when straw turns golden yellow and grains bite cleanly (~14% moisture).',
        weatherAdvice: 'Complete harvesting before pre-monsoon showers.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Pre-Sowing Irrigation & Line Sowing',
        timing: 'Day 0 – Day 10',
        dayStart: 0,
        dayEnd: 10,
        action: 'Treat seeds with fungicide, apply basal DAP + MOP + starter Urea, and drill sow at 20 cm row spacing.',
        tip: 'Keep sowing depth around 4-5 cm for uniform emergence.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Crown Root Initiation (CRI) Irrigation & Urea',
        timing: 'Day 20 – Day 28',
        dayStart: 20,
        dayEnd: 28,
        action: 'Give first critical irrigation at 21 days after sowing and apply 1st Urea top dressing (65 kg/ha).',
        tip: 'Never skip CRI irrigation—this is the single most important stage for yield.',
      },
      {
        stepNumber: 3,
        phase: 'growing',
        title: 'Weed Control & Jointing Dose',
        timing: 'Day 29 – Day 50',
        dayStart: 29,
        dayEnd: 50,
        action: 'Remove broadleaf/grassy weeds at Day 30-35, then give 2nd irrigation + remaining Urea at Day 40-45.',
        tip: 'Apply foliar Zinc (0.5%) if pale streaks appear on new leaves.',
      },
      {
        stepNumber: 4,
        phase: 'flowering',
        title: 'Heading, Flowering & Rust Monitoring',
        timing: 'Day 51 – Day 95',
        dayStart: 51,
        dayEnd: 95,
        action: 'Irrigate at flowering (Day 65-70) and milk stage (Day 85-90); check leaves weekly for yellow/brown rust.',
        tip: 'Irrigate only on calm days to prevent tall stalks from lodging.',
      },
      {
        stepNumber: 5,
        phase: 'harvest',
        title: 'Dry Down & Threshing',
        timing: 'Day 96 – Day 125',
        dayStart: 96,
        dayEnd: 125,
        action: 'Stop water 15-20 days before harvest, harvest golden dry crop, thresh promptly, and dry to <12% moisture.',
        tip: 'Incorporate leftover straw or compost it instead of burning.',
      },
    ],
  },
  corn: {
    id: 'corn',
    name: 'Corn',
    icon: '🌽',
    tamilName: 'மக்காச்சோளம்',
    season: 'Kharif',
    totalDays: 105,
    stages: {
      sowing: {
        irrigation: 'Light irrigation immediately after sowing; ensure zero standing water.',
        fertilizer: 'Apply 60 kg N, 30 kg P2O5, 25 kg K2O per ha as basal dose.',
        pestControl: 'Monitor seedlings for shoot fly and early Fall Armyworm whorls.',
        bestPractices: 'Sow on ridges at 60x20 cm spacing at 3-4 cm depth.',
        weatherAdvice: 'Ideal 22-30°C; ensure drainage channels are clear.',
        priority: 'medium',
      },
      growing: {
        irrigation: 'Irrigate every 10-12 days; critical moisture needed at knee-high stage.',
        fertilizer: 'Apply 1st Urea top dressing (30 kg/ha) at knee-high stage (25-30 DAS).',
        pestControl: 'Inspect central leaf whorls weekly for Fall Armyworm sawdust-like frass.',
        bestPractices: 'Keep field weed-free for the first 35 days; earth up soil at Day 30.',
        weatherAdvice: 'Avoid waterlogging during monsoon bursts.',
        priority: 'high',
      },
      flowering: {
        irrigation: 'Tasseling and silking are peak water stages—do not allow soil dryness.',
        fertilizer: 'Apply 2nd Urea top dressing (30 kg/ha) right before tasseling (~45-50 DAS).',
        pestControl: 'Protect tassels/cobs from borers using Bt or Emamectin benzoate if threshold reached.',
        bestPractices: 'Ensure adequate soil moisture for full cob tip-to-base pollination.',
        weatherAdvice: 'Temperatures above 35°C during silking require timely evening irrigation.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Stop irrigation when husks turn yellow-brown (15 days before harvest).',
        fertilizer: 'No fertilizer required during grain hardening.',
        pestControl: 'Dry cobs promptly on clean tarps to avoid aflatoxin mold and weevils.',
        bestPractices: 'Harvest when husks dry and black layer forms at kernel base; dry to 12% moisture.',
        weatherAdvice: 'Dry cobs in full sun before shelling.',
        priority: 'medium',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Ridge Sowing & Basal Nutrition',
        timing: 'Day 0 – Day 12',
        dayStart: 0,
        dayEnd: 12,
        action: 'Sow treated maize seeds on ridges at 60x20 cm spacing with basal P, K, and 1/3 Nitrogen.',
        tip: 'Ridge planting prevents waterlogging damage.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Knee-High Top Dressing & Armyworm Check',
        timing: 'Day 13 – Day 40',
        dayStart: 13,
        dayEnd: 40,
        action: 'Weed by Day 25, earth up ridges at Day 30 with 1st Urea split, and inspect whorls for Fall Armyworm.',
        tip: 'Apply neem oil or sand+lime pinch in whorls if early caterpillars appear.',
      },
      {
        stepNumber: 3,
        phase: 'flowering',
        title: 'Tasseling & Silking Moisture Lock',
        timing: 'Day 41 – Day 75',
        dayStart: 41,
        dayEnd: 75,
        action: 'Apply final Urea split at Day 45 and irrigate every 7-10 days through tasseling and silking.',
        tip: 'Never let plants wilt during silking or cobs will have missing kernels.',
      },
      {
        stepNumber: 4,
        phase: 'harvest',
        title: 'Cob Maturity, Shelling & Drying',
        timing: 'Day 76 – Day 105',
        dayStart: 76,
        dayEnd: 105,
        action: 'Stop watering when husks dry, harvest mature cobs, shell cleanly, and sun-dry grains to 12% moisture.',
        tip: 'Store shelled maize in airtight hermetic bags.',
      },
    ],
  },
  sugarcane: {
    id: 'sugarcane',
    name: 'Sugarcane',
    icon: '🎋',
    tamilName: 'கரும்பு',
    season: 'Annual',
    totalDays: 330,
    stages: {
      sowing: {
        irrigation: 'Irrigate immediately after planting setts and keep furrows moist for 30 days.',
        fertilizer: 'Apply full basal Phosphorus & Potassium plus organic compost in furrows.',
        pestControl: 'Treat 2-3 budded setts with Carbendazim + Chlorpyrifos before planting.',
        bestPractices: 'Plant healthy 7-8 month seed cane setts in deep furrows 75-90 cm apart.',
        weatherAdvice: 'Warm 20-32°C supports rapid bud sprouting.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Irrigate every 7-10 days during summer tillering; mulch trash between rows to save moisture.',
        fertilizer: 'Split Nitrogen into 3 doses at Day 45, Day 90, and Day 120.',
        pestControl: 'Watch for early shoot borer; do light earthing up at Day 45.',
        bestPractices: 'Perform full earthing up at Day 90-120 to prevent lodging and suppress weeds.',
        weatherAdvice: 'Trash mulching keeps root zone 3-4°C cooler in hot months.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Maintain steady moisture every 10-14 days during grand growth and cane elongation.',
        fertilizer: 'Apply foliar Potassium if needed; stop Nitrogen after Day 120 so sugar accumulates.',
        pestControl: 'Detrash dry lower leaves at Month 5 & 7 to prevent pyrilla and internode borer.',
        bestPractices: 'Propping/tying tall canes together prevents wind lodging.',
        weatherAdvice: 'Drain heavy monsoon water immediately to avoid red rot.',
        priority: 'medium',
      },
      harvest: {
        irrigation: 'Withhold irrigation 15-20 days before cutting to concentrate sucrose content.',
        fertilizer: 'No fertilizer for 4-5 months before harvest.',
        pestControl: 'Harvest red-rot affected clumps first and sanitize cutting knives.',
        bestPractices: 'Cut canes flush with ground level so ratoon buds sprout strongly.',
        weatherAdvice: 'Send cut cane to mill within 24 hours to avoid sucrose loss.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Sett Treatment & Furrow Planting',
        timing: 'Day 0 – Day 35',
        dayStart: 0,
        dayEnd: 35,
        action: 'Treat 2-bud setts with fungicide, plant in deep furrows with compost & basal P/K, and water lightly.',
        tip: 'Fill gaps by Day 30 using pre-sprouted polybag seedlings.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Tillering Fertilization & Trash Mulching',
        timing: 'Day 36 – Day 95',
        dayStart: 36,
        dayEnd: 95,
        action: 'Apply 1st & 2nd Nitrogen splits at Day 45 and Day 90, spread trash mulch, and do light earthing up.',
        tip: 'Trash mulching cuts irrigation need by 30% and blocks early shoot borer.',
      },
      {
        stepNumber: 3,
        phase: 'growing',
        title: 'Final Nitrogen & Full Earthing Up',
        timing: 'Day 96 – Day 150',
        dayStart: 96,
        dayEnd: 150,
        action: 'Apply final Nitrogen split at Day 120 and complete full earthing up along cane rows.',
        tip: 'Do not apply nitrogen after Day 120 or juice sugar purity drops.',
      },
      {
        stepNumber: 4,
        phase: 'flowering',
        title: 'Detrashing & Cane Propping',
        timing: 'Day 151 – Day 270',
        dayStart: 151,
        dayEnd: 270,
        action: 'Strip dry lower leaves at Month 5 and Month 7, tie tall stalks in clumps, and maintain 12-day irrigation.',
        tip: 'Good airflow reduces scale insects, mealybugs, and fungal rot.',
      },
      {
        stepNumber: 5,
        phase: 'harvest',
        title: 'Sugar Ripening & Ground-Level Cutting',
        timing: 'Day 271 – Day 330',
        dayStart: 271,
        dayEnd: 330,
        action: 'Stop irrigation 15-20 days prior, check Brix sweetness, and cut flush with soil for a strong ratoon crop.',
        tip: 'Crush harvested cane within 24 hours for peak recovery.',
      },
    ],
  },
  soybean: {
    id: 'soybean',
    name: 'Soybean',
    icon: '🌿',
    tamilName: 'சோயாபீன்',
    season: 'Kharif',
    totalDays: 100,
    stages: {
      sowing: {
        irrigation: 'Sow on moist soil; avoid heavy flooding which rots seeds.',
        fertilizer: 'Apply 20 kg N, 60 kg P2O5, 40 kg K2O, 20 kg Sulphur per ha.',
        pestControl: 'Inoculate seeds with Rhizobium culture + Trichoderma before sowing.',
        bestPractices: 'Maintain 45x5 cm spacing at 3-4 cm depth on broad-bed furrows.',
        weatherAdvice: 'Sow after good onset rain when soil holds enough moisture.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Provide supplementary irrigation if dry spell exceeds 12 days.',
        fertilizer: 'No extra Nitrogen needed if Rhizobium nodules are pink and active.',
        pestControl: 'Scout for stem fly, girdle beetle, and defoliating caterpillars.',
        bestPractices: 'Do two hand weedings at Day 20 and Day 35 before canopy closes.',
        weatherAdvice: 'Drain excess rain immediately to prevent root rot.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Critical stage: irrigate during flowering and pod filling if dry.',
        fertilizer: 'Spray 2% DAP or 19:19:19 foliar feed at early pod set for plump seeds.',
        pestControl: 'Monitor pod borer and whitefly; use pheromone traps and neem spray.',
        bestPractices: 'Do not disturb soil deeply once flowering begins.',
        weatherAdvice: 'Ideal 22-28°C with balanced moisture.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Stop watering 2 weeks before harvest as pods turn yellow-brown.',
        fertilizer: 'Leave root nodules and crop residue in soil to enrich next crop.',
        pestControl: 'Harvest promptly when pods mature to prevent pod shattering.',
        bestPractices: 'Harvest when 95% pods turn brown; thresh gently and dry to 12% moisture.',
        weatherAdvice: 'Harvest during dry weather to prevent seed splitting.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Rhizobium Inoculation & Bed Sowing',
        timing: 'Day 0 – Day 10',
        dayStart: 0,
        dayEnd: 10,
        action: 'Coat seeds with Trichoderma and Rhizobium culture, apply basal P/K/Sulphur, and sow 3-4 cm deep.',
        tip: 'Broad-bed furrows protect seeds from both drought and heavy rain.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Early Weeding & Nodule Check',
        timing: 'Day 11 – Day 35',
        dayStart: 11,
        dayEnd: 35,
        action: 'Weed at Day 20 and Day 35; pull 1 plant at Day 25 to confirm pink nitrogen-fixing root nodules.',
        tip: 'Control girdle beetle and green semilooper early before canopy closes.',
      },
      {
        stepNumber: 3,
        phase: 'flowering',
        title: 'Pod Setting Irrigation & Foliar Boost',
        timing: 'Day 36 – Day 70',
        dayStart: 36,
        dayEnd: 70,
        action: 'Ensure zero moisture stress during flowering and pod filling; spray 2% DAP foliar nutrition.',
        tip: 'Keep yellow sticky traps up to spot whitefly mosaic carriers.',
      },
      {
        stepNumber: 4,
        phase: 'harvest',
        title: 'Pod Browning & Careful Threshing',
        timing: 'Day 71 – Day 100',
        dayStart: 71,
        dayEnd: 100,
        action: 'Harvest when 95% pods turn golden-brown before shattering; dry seeds cleanly to 12% moisture.',
        tip: 'Use low drum speed while threshing so seed coats do not crack.',
      },
    ],
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    icon: '🍅',
    tamilName: 'தக்காளி',
    season: 'All Seasons',
    totalDays: 95,
    stages: {
      sowing: {
        irrigation: 'Give light drip or rose-can watering daily until seedlings establish.',
        fertilizer: 'Mix 10 tons/acre FYM + basal NPK (60:80:60 kg/ha) into raised beds.',
        pestControl: 'Cover nursery with 40-mesh insect net to block whitefly leaf-curl virus.',
        bestPractices: 'Transplant 25-day seedlings at 60x45 cm on raised mulched beds.',
        weatherAdvice: 'Transplant in late afternoon to avoid midday wilting.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Water consistently every 2-3 days via drip; avoid wetting leaves directly.',
        fertilizer: 'Apply 19:19:19 water-soluble NPK + Calcium Nitrate weekly via fertigation or drench.',
        pestControl: 'Install yellow sticky traps; spray Neem oil 3% or Copper Hydroxide for early blight.',
        bestPractices: 'Stake plants at Day 25-30 and pinch lower suckers up to first flower cluster.',
        weatherAdvice: 'Mulch beds to maintain cool soil temperature and block splash blight.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Keep moisture steady—uneven watering causes blossom-end rot and fruit cracking.',
        fertilizer: 'Switch to Potassium-rich feed (13:0:45 or 0:0:50) + Boron spray for fruit set.',
        pestControl: 'Set pheromone traps for fruit borer; remove any virus-curled plants immediately.',
        bestPractices: 'Gently tap stakes in the morning to boost pollination in humid weather.',
        weatherAdvice: 'Provide partial shade net if daytime temperature crosses 36°C.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Reduce water slightly once fruits begin turning red to improve sweetness and shelf life.',
        fertilizer: 'Give light Potash + Calcium maintenance between pickings.',
        pestControl: 'Maintain pre-harvest interval strictly before picking ripe fruits.',
        bestPractices: 'Pick at breaker/pink stage for distant markets or full red for local sale in ventilated crates.',
        weatherAdvice: 'Pick in cool morning hours and keep crates out of direct sun.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Raised Bed Prep & Protected Transplanting',
        timing: 'Day 0 – Day 15',
        dayStart: 0,
        dayEnd: 15,
        action: 'Prepare raised beds with compost + basal NPK, lay silver-black mulch/drip, and transplant healthy 25-day seedlings.',
        tip: 'Dip roots in Trichoderma solution before planting to guard against wilt.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Staking, Pruning & Early Blight Shield',
        timing: 'Day 16 – Day 38',
        dayStart: 16,
        dayEnd: 38,
        action: 'Install bamboo/trellis stakes by Day 25, remove lower suckers, start weekly NPK + Calcium feeds, and place yellow sticky traps.',
        tip: 'Removing leaves touching soil stops fungal Septoria and Early Blight splash.',
      },
      {
        stepNumber: 3,
        phase: 'flowering',
        title: 'Flower Set, Calcium-Boron & Borer Watch',
        timing: 'Day 39 – Day 65',
        dayStart: 39,
        dayEnd: 65,
        action: 'Keep soil moisture even, apply Potash + Calcium Nitrate + Boron spray, and watch fruits for borer holes.',
        tip: 'Even watering prevents black sunken bottoms (blossom-end rot) on tomatoes.',
      },
      {
        stepNumber: 4,
        phase: 'harvest',
        title: 'Staggered Picking & Crate Grading',
        timing: 'Day 66 – Day 95',
        dayStart: 66,
        dayEnd: 95,
        action: 'Harvest every 3-4 days in morning hours, grade by size/ripeness, and pack in plastic crates.',
        tip: 'Picking at breaker-pink stage gives 5-7 days longer transport life.',
      },
    ],
  },
  potato: {
    id: 'potato',
    name: 'Potato',
    icon: '🥔',
    tamilName: 'உருளைக்கிழங்கு',
    season: 'Rabi',
    totalDays: 105,
    stages: {
      sowing: {
        irrigation: 'Light pre-planting moisture; first light irrigation 5-7 days after planting.',
        fertilizer: 'Apply 60 kg N, 80 kg P2O5, 100 kg K2O per ha in ridges at planting.',
        pestControl: 'Treat cut seed tubers with Mancozeb (2.5g/L) and shade-dry for 24h before planting.',
        bestPractices: 'Plant sprouted 30-40g seed tubers at 60x20 cm spacing in loose ridge soil.',
        weatherAdvice: 'Cool temperatures (15-22°C) are ideal for sprouting and tuber formation.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Irrigate lightly every 7-10 days; keep ridges moist without flooding furrows.',
        fertilizer: 'Top-dress remaining 60 kg Nitrogen/ha at earthing up (25-30 DAP).',
        pestControl: 'Scout weekly for aphids and early/late blight during cool foggy mornings.',
        bestPractices: 'Earth up soil firmly around stems at Day 25-30 so developing tubers stay covered.',
        weatherAdvice: 'If fog/rain persists at 15-20°C, spray preventive fungicide for late blight.',
        priority: 'high',
      },
      flowering: {
        irrigation: 'Tuber bulking phase: maintain uniform ridge moisture; never let soil dry and crack.',
        fertilizer: 'Spray 1% Potassium Sulphate for larger, denser tubers.',
        pestControl: 'Protect foliage from late blight and tuber moth; check exposed tubers and cover with soil.',
        bestPractices: 'Ensure zero green tubers are exposed to sunlight.',
        weatherAdvice: 'Cool nights (<18°C) maximize tuber starch accumulation.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Stop watering 10-15 days before digging; cut haulms (tops) to cure skins.',
        fertilizer: 'No fertilizer after Day 60.',
        pestControl: 'Discard bruised or rotted tubers immediately before bagging.',
        bestPractices: 'Dig carefully when skin does not rub off easily; cure in shade for 5-7 days.',
        weatherAdvice: 'Harvest on dry sunny days and store in cool, dark, airy sheds.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Seed Tuber Treatment & Ridge Planting',
        timing: 'Day 0 – Day 15',
        dayStart: 0,
        dayEnd: 15,
        action: 'Treat sprouted seed tubers with Mancozeb, apply basal NPK + Potash, and plant 5-7 cm deep on ridges.',
        tip: 'Keep soil loose and clod-free so tubers expand evenly.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Earthing Up & Nitrogen Top Dressing',
        timing: 'Day 16 – Day 40',
        dayStart: 16,
        dayEnd: 40,
        action: 'Weed at Day 25, top-dress remaining Nitrogen, and mound soil high around stems (earthing up).',
        tip: 'Proper earthing up prevents green sunburnt tubers and tuber moth entry.',
      },
      {
        stepNumber: 3,
        phase: 'flowering',
        title: 'Tuber Bulking & Late Blight Watch',
        timing: 'Day 41 – Day 80',
        dayStart: 41,
        dayEnd: 80,
        action: 'Keep irrigation steady every 7-8 days, spray Potash boost, and inspect lower leaves after fog for blight.',
        tip: 'Preventive Copper/Mancozeb spray during cloudy/foggy weeks saves the crop.',
      },
      {
        stepNumber: 4,
        phase: 'harvest',
        title: 'Haulm Cutting, Curing & Digging',
        timing: 'Day 81 – Day 105',
        dayStart: 81,
        dayEnd: 105,
        action: 'Cut tops 10 days before harvest to harden tuber skin, stop water, dig gently, and cure in shade.',
        tip: 'Cure potatoes in a cool ventilated heap for 5-7 days before cold storage.',
      },
    ],
  },
  onion: {
    id: 'onion',
    name: 'Onion',
    icon: '🧅',
    tamilName: 'வெங்காயம்',
    season: 'Rabi & Kharif',
    totalDays: 120,
    stages: {
      sowing: {
        irrigation: 'Give light irrigation right after transplanting, then every 3-4 days until roots take.',
        fertilizer: 'Apply 50 kg N, 50 kg P2O5, 50 kg K2O, 30 kg Sulphur per ha at transplanting.',
        pestControl: 'Dip seedling roots in Carbendazim + Pseudomonas before planting.',
        bestPractices: 'Transplant 6-8 week seedlings at 15x10 cm on flat or raised beds without burying bulb collar.',
        weatherAdvice: 'Cool mild weather favors early leaf growth.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Irrigate every 7-8 days; maintain shallow root-zone moisture.',
        fertilizer: 'Apply remaining 50 kg N/ha in two splits at Day 30 and Day 45 + Sulphur for pungency.',
        pestControl: 'Watch leaf sheaths closely for tiny thrips; use blue sticky traps and Neem/Spinosad.',
        bestPractices: 'Shallow weeding at Day 20 and Day 40 without injuring shallow roots.',
        weatherAdvice: 'Dry sunny days with cool nights support rapid leaf development.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Bulb enlargement stage: maintain regular light irrigation every 6-7 days.',
        fertilizer: 'Apply Potash foliar spray (0:0:50); stop Nitrogen after Day 55 to avoid thick necks.',
        pestControl: 'Inspect leaves for purple blotch lesions; improve drainage if tips yellow.',
        bestPractices: 'Pinch out any premature flower stalks (bolters) immediately.',
        weatherAdvice: 'Longer day length and warm dry air trigger crisp bulb sizing.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Stop irrigation completely 12-15 days before harvest once 50% tops fall over (neck fall).',
        fertilizer: 'No fertilizer during bulb curing.',
        pestControl: 'Sort out split, bolted, or soft bulbs before storing.',
        bestPractices: 'Lift bulbs when 75% tops topple, windrow-cure 3-4 days with tops covering bulbs, then trim necks 2-3 cm above bulb.',
        weatherAdvice: 'Cure under shade after initial field drying to prevent sun-scald.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Shallow Transplanting & Sulphur Basal',
        timing: 'Day 0 – Day 15',
        dayStart: 0,
        dayEnd: 15,
        action: 'Apply compost + basal NPK + Sulphur, transplant 45-day seedlings shallow at 15x10 cm, and water lightly.',
        tip: 'Deep planting restricts bulb expansion—keep root crown near surface.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Weeding, Nitrogen Splits & Thrips Control',
        timing: 'Day 16 – Day 55',
        dayStart: 16,
        dayEnd: 55,
        action: 'Weed gently at Day 20 & 40, apply Urea splits at Day 30 & 45, and check curled inner leaves for thrips.',
        tip: 'Use blue sticky traps (15/acre) and stop Nitrogen by Day 55.',
      },
      {
        stepNumber: 3,
        phase: 'flowering',
        title: 'Bulb Sizing & Purple Blotch Watch',
        timing: 'Day 56 – Day 95',
        dayStart: 56,
        dayEnd: 95,
        action: 'Give steady 6-7 day drip/light irrigation, apply Potash boost, and remove any early flower stalks.',
        tip: 'Consistent moisture prevents double/split bulbs.',
      },
      {
        stepNumber: 4,
        phase: 'harvest',
        title: 'Neck Fall, Field Curing & Storage',
        timing: 'Day 96 – Day 120',
        dayStart: 96,
        dayEnd: 120,
        action: 'Stop watering when 50% necks fall, harvest at 75% neck fall, cure 4-5 days in windrows, and trim 2.5 cm necks.',
        tip: 'Never pull green tops off fresh bulbs—let necks dry tight for 4+ months storage.',
      },
    ],
  },
  chili: {
    id: 'chili',
    name: 'Chili',
    icon: '🌶️',
    tamilName: 'மிளகாய்',
    season: 'All Seasons',
    totalDays: 140,
    stages: {
      sowing: {
        irrigation: 'Light watering right after transplanting and every 2-3 days during establishment.',
        fertilizer: 'Apply 10 tons/acre FYM + basal 50:60:50 kg NPK/ha on raised beds.',
        pestControl: 'Protect seedlings from damping off with Trichoderma drench.',
        bestPractices: 'Transplant 35-day seedlings at 60x45 cm on well-drained raised beds.',
        weatherAdvice: 'Avoid transplanting in waterlogged soil.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Water every 5-7 days via drip; chili dislikes wet feet.',
        fertilizer: 'Apply 1st Nitrogen + Calcium split at Day 30 after transplanting.',
        pestControl: 'Monitor new leaves for upward curling (thrips) or downward curling (mites) and spray Neem oil.',
        bestPractices: 'Keep rows weed-free and mulch beds to retain even moisture.',
        weatherAdvice: 'Warm 22-30°C promotes vigorous branching.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Maintain steady light irrigation; water stress drops flowers rapidly.',
        fertilizer: 'Apply Potash + Micronutrient (Boron/Zinc) foliar spray to reduce flower drop.',
        pestControl: 'Check buds and fruits for fruit borer and anthracnose die-back.',
        bestPractices: 'Do not over-water during flowering; stake heavy plants if fruiting densely.',
        weatherAdvice: 'High midday heat (>35°C) benefits from light evening irrigation.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Light irrigation after every picking keeps subsequent flushes producing.',
        fertilizer: 'Fertigate balanced 19:19:19 or 13:0:45 after each harvest flush.',
        pestControl: 'Remove spotted anthracnose fruits promptly so rot does not spread.',
        bestPractices: 'Pick green chilies at glossy full size or red chilies when fully crimson and firm.',
        weatherAdvice: 'Sun-dry red chilies on raised clean mats/tarps to prevent white bleaching.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: 'Raised Bed Planting & Root Drench',
        timing: 'Day 0 – Day 15',
        dayStart: 0,
        dayEnd: 15,
        action: 'Prepare raised beds with compost + basal NPK, transplant 35-day seedlings at 60x45 cm, and drench with Trichoderma.',
        tip: 'Raised beds prevent Phytophthora root rot during rain.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Leaf Curl (Thrips/Mites) Shield & Feed',
        timing: 'Day 16 – Day 45',
        dayStart: 16,
        dayEnd: 45,
        action: 'Apply 1st Urea + Potash split at Day 30, mulch beds, and spray Neem oil (3-5 ml/L) weekly against thrips and mites.',
        tip: 'Upward leaf cup = thrips; downward leaf curl = mites. Check leaf undersides.',
      },
      {
        stepNumber: 3,
        phase: 'flowering',
        title: 'Flower Retention & Fruit Setting',
        timing: 'Day 46 – Day 85',
        dayStart: 46,
        dayEnd: 85,
        action: 'Keep drip moisture steady, spray Boron + Potash to hold blossoms, and inspect fruits for borer/anthracnose.',
        tip: 'Avoid sudden flooding or dry spells during flowering.',
      },
      {
        stepNumber: 4,
        phase: 'harvest',
        title: 'Multi-Flush Picking & Red Drying',
        timing: 'Day 86 – Day 140',
        dayStart: 86,
        dayEnd: 140,
        action: 'Pick green or ripe red pods every 7-10 days with stalks intact; give light feed after each picking.',
        tip: 'Spread red pods in thin single layers on clean tarps for vibrant color.',
      },
    ],
  },
};

function createGenericCropProfile(cropName: string): CropProfile {
  const display = cropName
    .trim()
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Custom Crop';

  return {
    id: cropName.toLowerCase(),
    name: display,
    icon: '🌱',
    tamilName: display,
    season: 'Seasonal',
    totalDays: 110,
    stages: {
      sowing: {
        irrigation: `Provide light moisture immediately after planting ${display} so seeds/seedlings establish evenly.`,
        fertilizer: `Apply well-decomposed compost and balanced basal NPK tailored to ${display} soil test.`,
        pestControl: 'Treat seeds/roots with Trichoderma or bio-protectant before planting.',
        bestPractices: `Maintain recommended spacing and clear drainage channels for ${display}.`,
        weatherAdvice: 'Avoid planting right before heavy downpours or extreme heat.',
        priority: 'high',
      },
      growing: {
        irrigation: 'Keep root zone evenly moist without waterlogging; check top 5 cm soil before watering.',
        fertilizer: `Apply split Nitrogen top dressing at 25-30 days for strong ${display} vegetative growth.`,
        pestControl: 'Scout leaves weekly and install yellow sticky traps + preventive Neem oil (3-5ml/L).',
        bestPractices: 'Complete weeding in the first 30-40 days and mulch around plant bases.',
        weatherAdvice: 'Monitor weekly forecasts and adjust irrigation after rainfall.',
        priority: 'medium',
      },
      flowering: {
        irrigation: 'Maintain consistent moisture—flowering and fruit/grain set are the most water-sensitive stages.',
        fertilizer: 'Supplement Phosphorus & Potassium (e.g., 2% DAP or 0:0:50 foliar) to support yield.',
        pestControl: 'Monitor flowers and young pods/fruits closely for borers and fungal spots.',
        bestPractices: 'Avoid heavy field traffic and high-dose nitrogen during flowering.',
        weatherAdvice: 'Protect from heat waves with timely evening irrigation.',
        priority: 'high',
      },
      harvest: {
        irrigation: 'Taper off irrigation 10-14 days before harvest for better quality and dry handling.',
        fertilizer: 'Stop all fertilizers well ahead of harvest.',
        pestControl: 'Follow pre-harvest intervals strictly and clean storage bins before packing.',
        bestPractices: `Harvest ${display} at peak maturity during cool morning hours and grade cleanly.`,
        weatherAdvice: 'Choose a dry weather window for harvesting and drying.',
        priority: 'high',
      },
    },
    steps: [
      {
        stepNumber: 1,
        phase: 'sowing',
        title: `Prepare Soil & Plant ${display}`,
        timing: 'Day 0 – Day 15',
        dayStart: 0,
        dayEnd: 15,
        action: `Prepare well-drained beds, mix compost + basal NPK, treat seeds/seedlings, and plant ${display} at proper spacing.`,
        tip: 'Good early drainage prevents seedling damping-off.',
      },
      {
        stepNumber: 2,
        phase: 'growing',
        title: 'Weeding, Mulching & Vegetative Feed',
        timing: 'Day 16 – Day 45',
        dayStart: 16,
        dayEnd: 45,
        action: 'Remove weeds at Day 20-25, mulch root zone, apply 1st top dressing, and inspect leaf undersides weekly.',
        tip: 'Preventive Neem oil spray keeps sucking pests below damaging levels.',
      },
      {
        stepNumber: 3,
        phase: 'flowering',
        title: 'Flowering Support & Moisture Protection',
        timing: 'Day 46 – Day 80',
        dayStart: 46,
        dayEnd: 80,
        action: 'Keep irrigation regular without drought stress and boost Potassium/Micronutrients for healthy fruiting/grain set.',
        tip: 'Install pheromone or sticky traps to catch pests before fruit damage.',
      },
      {
        stepNumber: 4,
        phase: 'harvest',
        title: 'Maturity Check, Harvest & Storage',
        timing: 'Day 81 – Day 110',
        dayStart: 81,
        dayEnd: 110,
        action: `Reduce water before harvest, pick ${display} at proper maturity in morning hours, dry/cool, and grade cleanly.`,
        tip: 'Record total yield and input costs for next season optimization.',
      },
    ],
  };
}

export function getCropProfile(cropName?: string): CropProfile {
  if (!cropName) return CROP_PROFILES.rice;
  const key = cropName.trim().toLowerCase();
  if (CROP_PROFILES[key]) return CROP_PROFILES[key];
  if (key.includes('paddy') || key.includes('rice')) return CROP_PROFILES.rice;
  if (key.includes('maize') || key.includes('corn')) return CROP_PROFILES.corn;
  if (key.includes('chilli') || key.includes('chili') || key.includes('mirchi')) return CROP_PROFILES.chili;
  if (key.includes('tomato')) return CROP_PROFILES.tomato;
  if (key.includes('potato')) return CROP_PROFILES.potato;
  if (key.includes('onion')) return CROP_PROFILES.onion;
  if (key.includes('cotton')) return CROP_PROFILES.cotton;
  if (key.includes('wheat')) return CROP_PROFILES.wheat;
  if (key.includes('sugar')) return CROP_PROFILES.sugarcane;
  if (key.includes('soy')) return CROP_PROFILES.soybean;
  return createGenericCropProfile(cropName);
}

export function getRegisteredCropTimeline(params: {
  cropName?: string;
  plantedDate?: string;
  registeredStage?: string;
  soilType?: string;
  irrigationType?: string;
}) {
  const profile = getCropProfile(params.cropName);
  const stageMap: Record<string, GrowthStageId> = {
    preparation: 'sowing',
    sowing: 'sowing',
    growing: 'growing',
    flowering: 'flowering',
    harvest: 'harvest',
  };

  let daysSincePlanting: number | null = null;
  if (params.plantedDate && params.plantedDate !== 'Not planted') {
    const parsed = new Date(params.plantedDate);
    if (!Number.isNaN(parsed.getTime())) {
      const diff = Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24));
      daysSincePlanting = Math.max(0, diff);
    }
  }

  let currentStage: GrowthStageId =
    stageMap[(params.registeredStage || '').toLowerCase()] || 'growing';

  // If plantedDate is valid, derive realistic stage when daysSincePlanting maps cleanly
  if (daysSincePlanting !== null) {
    const ratio = daysSincePlanting / profile.totalDays;
    if (ratio < 0.18) currentStage = 'sowing';
    else if (ratio < 0.52) currentStage = 'growing';
    else if (ratio < 0.8) currentStage = 'flowering';
    else currentStage = 'harvest';
  }

  const stageOrder: GrowthStageId[] = ['sowing', 'growing', 'flowering', 'harvest'];
  const currentStageIndex = stageOrder.indexOf(currentStage);

  const stepsWithStatus = profile.steps.map((step) => {
    let status: 'completed' | 'current' | 'upcoming' = 'upcoming';
    if (daysSincePlanting !== null) {
      if (daysSincePlanting > step.dayEnd) status = 'completed';
      else if (daysSincePlanting >= step.dayStart && daysSincePlanting <= step.dayEnd) status = 'current';
      else status = 'upcoming';
    } else {
      const stepStageIdx = stageOrder.indexOf(step.phase);
      if (stepStageIdx < currentStageIndex) status = 'completed';
      else if (stepStageIdx === currentStageIndex) status = 'current';
      else status = 'upcoming';
    }
    return { ...step, status };
  });

  // Ensure at least one step is marked current if planted past totalDays
  if (stepsWithStatus.length > 0 && !stepsWithStatus.some((s) => s.status === 'current')) {
    const hasUpcoming = stepsWithStatus.find((s) => s.status === 'upcoming');
    if (hasUpcoming) hasUpcoming.status = 'current';
    else stepsWithStatus[stepsWithStatus.length - 1].status = 'current';
  }

  const progressPercent =
    daysSincePlanting !== null
      ? Math.min(100, Math.max(5, Math.round((daysSincePlanting / profile.totalDays) * 100)))
      : currentStage === 'sowing'
        ? 15
        : currentStage === 'growing'
          ? 45
          : currentStage === 'flowering'
            ? 75
            : 95;

  const daysRemaining =
    daysSincePlanting !== null ? Math.max(0, profile.totalDays - daysSincePlanting) : null;

  const soilTip = params.soilType
    ? `Registered Soil (${params.soilType}): ${
        params.soilType.toLowerCase().includes('clay')
          ? 'Retains water longer—ensure excess rainwater drains well and avoid over-irrigation.'
          : params.soilType.toLowerCase().includes('sand')
            ? 'Drains fast—use smaller, more frequent irrigations and add organic mulch.'
            : 'Balanced water & nutrient holding—stick to scheduled split feeds.'
      }`
    : null;

  const irrigationTip = params.irrigationType
    ? `Irrigation System (${params.irrigationType}): ${
        params.irrigationType.toLowerCase().includes('drip')
          ? 'Great for fertigation—split water-soluble nutrients weekly right to the root zone.'
          : params.irrigationType.toLowerCase().includes('sprinkler')
            ? 'Irrigate in early morning so foliage dries before nightfall to minimize fungal disease.'
            : 'Monitor field moisture before each cycle to prevent root stagnation.'
      }`
    : null;

  return {
    profile,
    daysSincePlanting,
    daysRemaining,
    currentStage,
    progressPercent,
    steps: stepsWithStatus,
    soilTip,
    irrigationTip,
  };
}

export const SUPPORTED_CROPS = Object.values(CROP_PROFILES);
