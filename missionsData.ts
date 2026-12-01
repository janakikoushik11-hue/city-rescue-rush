export type Lang = 'en' | 'te';

export interface SmartBinTelemetry {
  binId: string;
  qrHash: string;
  zoneEn: string;
  zoneTe: string;
  fillPct: number;
  weightKg: number;
  wasteTypeEn: string;
  wasteTypeTe: string;
  lastScan: string;
  alertStatus: 'CRITICAL' | 'WARNING' | 'MISMATCH' | 'NORMAL';
  ruleEn: string;
  ruleTe: string;
}

export interface MissionDef {
  id: number;
  hasBarrier: boolean;
  title: Record<Lang, string>;
  tag: Record<Lang, string>;
  prompt: Record<Lang, string>;
  options: Record<Lang, [string, string, string, string]>;
  correctIndex: number;
  feedbackCorrect: Record<Lang, string>;
  feedbackWrong: Record<Lang, string>;
  ecoBotHint: Record<Lang, string>;
  qrTelemetry: SmartBinTelemetry;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 1,
    hasBarrier: false,
    title: {
      en: 'Mission 1: Priority Dispatch',
      te: 'మిషన్ 1: ప్రాధాన్యత డిస్పాచ్',
    },
    tag: {
      en: 'ZONE TRIAGE',
      te: 'జోన్ ప్రాధాన్యత',
    },
    prompt: {
      en: 'One truck is ready! Hospital Bio-Bin is 95% full and Park Dry Leaves is 20% full. Where do you send it first?',
      te: 'ఒకే ట్రక్ సిద్ధంగా ఉంది! ఆసుపత్రి బయో-బిన్ 95%, పార్క్ ఎండు ఆకుల బిన్ 20% నిండాయి. ముందుగా ఎక్కడికి పంపాలి?',
    },
    options: {
      en: [
        'Hospital Bio-Bin (95%) first, then Park later',
        'Park Dry Leaves (20%) because it is closer',
        'Wait until both reach 100% full',
        'Mix hospital waste with park leaves',
      ],
      te: [
        'ముందు ఆసుపత్రి బయో-బిన్ (95%), తర్వాత పార్క్ బిన్',
        'దగ్గరలో ఉన్న పార్క్ ఆకుల బిన్ (20%) కు ముందు పంపాలి',
        'రెండూ 100% నిండే వరకు వేచి ఉండాలి',
        'ఆసుపత్రి వ్యర్థాలను, ఆకులను ఒకేచోట కలపాలి',
      ],
    },
    correctIndex: 0,
    feedbackCorrect: {
      en: 'Great triage! High-fill hospital bio-waste always gets top priority.',
      te: 'సరైన నిర్ణయం! 95% నిండిన ఆసుపత్రి బయో-వ్యర్థాలకు మొదటి ప్రాధాన్యత ఇవ్వాలి.',
    },
    feedbackWrong: {
      en: 'Always clear high-risk 90%+ hospital bins before low-fill park bins!',
      te: 'ఆరోగ్య భద్రత కోసం 90% పైగా నిండిన ఆసుపత్రి బిన్‌ను ముందుగా శుభ్రం చేయాలి.',
    },
    ecoBotHint: {
      en: 'Check both fill % and health risk—one bin is nearly full with medical waste.',
      te: 'బిన్ నిండిన % మరియు ఆరోగ్య ప్రమాదాన్ని చూడండి—ఒక బిన్ వైద్య వ్యర్థాలతో 95% నిండింది.',
    },
    qrTelemetry: {
      binId: 'BIN-HOSP-04',
      qrHash: 'QR-992A-MED',
      zoneEn: 'City General Hospital Gate',
      zoneTe: 'సిటీ జనరల్ ఆసుపత్రి గేట్',
      fillPct: 95,
      weightKg: 118,
      wasteTypeEn: 'Bio-Hazard / Medical',
      wasteTypeTe: 'బయో-హాజర్డ్ / వైద్య వ్యర్థాలు',
      lastScan: '09:42 AM',
      alertStatus: 'CRITICAL',
      ruleEn: 'Dispatch immediately when Bio-Hazard bins exceed 80%.',
      ruleTe: 'బయో-వ్యర్థాల బిన్ 80% దాటితే వెంటనే డిస్పాచ్ చేయాలి.',
    },
  },
  {
    id: 2,
    hasBarrier: true,
    title: {
      en: 'Mission 2: Vehicle Delay',
      te: 'మిషన్ 2: వాహన ఆలస్యం',
    },
    tag: {
      en: 'FLEET BACKUP',
      te: 'బ్యాకప్ వాహనం',
    },
    prompt: {
      en: 'Truck TRK-02 is stuck in traffic, while Market Wet Organic bin hit 90% in hot sun! What is your move?',
      te: 'ట్రక్ TRK-02 ట్రాఫిక్‌లో చిక్కుకుంది, కానీ మార్కెట్ తడి చెత్త బిన్ ఎండలో 90% నిండింది! ఏం చేయాలి?',
    },
    options: {
      en: [
        'Skip market collection until tomorrow morning',
        'Send backup EV truck via clear East Service Lane',
        'Dump wet food waste onto the sidewalk',
        'Turn off the Smart Bin QR alert light',
      ],
      te: [
        'రేపు ఉదయం వరకు మార్కెట్ సేకరణ ఆపేయాలి',
        'ఖాళీగా ఉన్న తూర్పు లేన్ ద్వారా బ్యాకప్ EV ట్రక్ పంపాలి',
        'తడి ఆహార వ్యర్థాలను ఫుట్‌పాత్‌పై పారేయాలి',
        'స్మార్ట్ బిన్ QR అలర్ట్ లైట్ ఆఫ్ చేయాలి',
      ],
    },
    correctIndex: 1,
    feedbackCorrect: {
      en: 'Smart fleet backup! Keeping wet market waste moving prevents odor.',
      te: 'చాలా బాగుంది! బ్యాకప్ EV పంపడం వల్ల మార్కెట్‌లో దుర్వాసన రాకుండా ఉంటుంది.',
    },
    feedbackWrong: {
      en: 'Wet food waste spoils fast in heat—always dispatch a backup vehicle.',
      te: 'ఎండలో తడి చెత్త త్వరగా పాడవుతుంది—తప్పకుండా బ్యాకప్ వాహనాన్ని పంపాలి.',
    },
    ecoBotHint: {
      en: 'Wet market waste cannot wait in heat! Use reserve fleet capacity on a clear lane.',
      te: 'ఎండలో తడి చెత్త ఆలస్యం కాకూడదు! ఖాళీ మార్గంలో బ్యాకప్ వాహనాన్ని పంపండి.',
    },
    qrTelemetry: {
      binId: 'BIN-MKT-07',
      qrHash: 'QR-441F-WET',
      zoneEn: 'Central Produce Market',
      zoneTe: 'సెంట్రల్ కూరగాయల మార్కెట్',
      fillPct: 90,
      weightKg: 142,
      wasteTypeEn: 'Wet Organic Waste',
      wasteTypeTe: 'తడి సేంద్రియ వ్యర్థాలు',
      lastScan: '11:15 AM',
      alertStatus: 'CRITICAL',
      ruleEn: 'Hot-weather Wet Organic bins need rapid backup if primary trucks stall.',
      ruleTe: 'ప్రధాన ట్రక్ ఆలస్యమైతే తడి చెత్త బిన్లకు వెంటనే బ్యాకప్ పంపాలి.',
    },
  },
  {
    id: 3,
    hasBarrier: true,
    title: {
      en: 'Mission 3: Road Blockage',
      te: 'మిషన్ 3: రోడ్డు అడ్డంకి',
    },
    tag: {
      en: 'SAFE DETOUR',
      te: 'సురక్షిత దారి మళ్లింపు',
    },
    prompt: {
      en: 'Roadwork barriers closed Main Avenue ahead of TRK-01 on its way to Metro Dry Bin (88%). How should it proceed?',
      te: 'మెట్రో పొడి బిన్ (88%) వద్దకు వెళ్లే మెయిన్ రోడ్డును నిర్మాణ బారికేడ్లు మూసేశాయి. TRK-01 ఎలా వెళ్లాలి?',
    },
    options: {
      en: [
        'Push slowly through the orange barriers',
        'Cancel all Metro pickups for the whole week',
        'Take Canal Bypass detour and log the blockage on radar',
        'Drive backward down a pedestrian footpath',
      ],
      te: [
        'నారింజ బారికేడ్లను నెట్టుకుంటూ నెమ్మదిగా వెళ్లాలి',
        'వారమంతా మెట్రో పికప్‌లను రద్దు చేయాలి',
        'కెనాల్ బైపాస్ దారిలో వెళ్లి రాడార్‌లో బ్లాక్ వివరాలు నమోదు చేయాలి',
        'పాదచారుల దారిలో రివర్స్‌లో నడపాలి',
      ],
    },
    correctIndex: 2,
    feedbackCorrect: {
      en: 'Safe detour! Rerouting keeps workers safe and recycling on schedule.',
      te: 'సరైన రూటింగ్! బైపాస్ దారితో భద్రత, సమయపాలన రెండూ ఉంటాయి.',
    },
    feedbackWrong: {
      en: 'Never cross roadwork barriers—take an official bypass and alert radar.',
      te: 'బారికేడ్లను దాటకూడదు! సురక్షిత బైపాస్ దారిని ఎంచుకుని రాడార్‌లో నమోదు చేయాలి.',
    },
    ecoBotHint: {
      en: 'Pick the safe route that keeps Metro pickups moving without breaking barriers.',
      te: 'బారికేడ్లను దాటకుండా సేవ కొనసాగే సురక్షిత బైపాస్ మార్గాన్ని ఎంచుకోండి.',
    },
    qrTelemetry: {
      binId: 'BIN-MTR-11',
      qrHash: 'QR-718C-DRY',
      zoneEn: 'Metro North Concourse',
      zoneTe: 'మెట్రో నార్త్ జంక్షన్',
      fillPct: 88,
      weightKg: 64,
      wasteTypeEn: 'Dry Recyclables',
      wasteTypeTe: 'పొడి రీసైకిల్ వ్యర్థాలు',
      lastScan: '12:08 PM',
      alertStatus: 'WARNING',
      ruleEn: 'Log roadwork detours on dispatch radar so trailing trucks reroute.',
      ruleTe: 'దారి మళ్లింపులను డిస్పాచ్ రాడార్‌లో నమోదు చేస్తే ఇతర ట్రక్కులు సురక్షితంగా వెళ్తాయి.',
    },
  },
  {
    id: 4,
    hasBarrier: false,
    title: {
      en: 'Mission 4: Repeated Reports',
      te: 'మిషన్ 4: పునరావృత ఫిర్యాదులు',
    },
    tag: {
      en: 'ROOT CAUSE',
      te: 'మూల కారణం',
    },
    prompt: {
      en: 'School Zone bin gets 4 overflow alerts weekly at 3 PM despite morning pickups. What fixes the root cause?',
      te: 'ఉదయం క్లియర్ చేస్తున్నా స్కూల్ జోన్ బిన్ మధ్యాహ్నం 3 గంటలకు నిండిపోతోంది. శాశ్వత పరిష్కారం ఏమిటి?',
    },
    options: {
      en: [
        'Block citizen QR alerts from the school',
        'Remove the bin so complaints stop',
        'Only sweep on Sundays regardless of school hours',
        'Add twin Wet/Dry bins and an extra 3 PM pickup',
      ],
      te: [
        'స్కూల్ నుండి పౌరుల QR ఫిర్యాదులను బ్లాక్ చేయాలి',
        'ఫిర్యాదులు ఆపడానికి ఆ బిన్‌నే తొలగించాలి',
        'ఆదివారం మాత్రమే క్లియర్ చేయాలి',
        'తడి/పొడి జంట బిన్లు పెట్టి 3 PM కు అదనపు పికప్ పెట్టాలి',
      ],
    },
    correctIndex: 3,
    feedbackCorrect: {
      en: 'Root cause fixed! Twin sorted bins + peak-hour pickup stop overflows.',
      te: 'సరైన పరిష్కారం! జంట బిన్లు మరియు రద్దీ వేళ అదనపు పికప్ సమస్యను ఆపుతాయి.',
    },
    feedbackWrong: {
      en: 'Never hide reports—adjust bin capacity and add an after-school pickup.',
      te: 'ఫిర్యాదులను ఆపడం కాదు—తడి/పొడి బిన్లు మరియు మధ్యాహ్నం పికప్ ఏర్పాటు చేయాలి.',
    },
    ecoBotHint: {
      en: 'Look at WHEN it overflows (3 PM) and match both sorting and pickup timing.',
      te: 'బిన్ ఎప్పుడు నిండుతోంది (3 PM) గమనించి, సరైన బిన్లు మరియు పికప్ సమయం ఎంచుకోండి.',
    },
    qrTelemetry: {
      binId: 'BIN-SCH-03',
      qrHash: 'QR-305K-MIX',
      zoneEn: 'Sunrise School Lane',
      zoneTe: 'సన్రైజ్ స్కూల్ వీధి',
      fillPct: 92,
      weightKg: 98,
      wasteTypeEn: 'Mixed Peak Overflow',
      wasteTypeTe: 'కలిసిన తడి & పొడి వ్యర్థాలు',
      lastScan: '03:05 PM',
      alertStatus: 'WARNING',
      ruleEn: 'Repeat QR alerts mean bin capacity or pickup timing must adapt.',
      ruleTe: 'వరుస QR అలర్ట్లు వస్తే పికప్ సమయం లేదా బిన్ సామర్థ్యం మార్చాలి.',
    },
  },
  {
    id: 5,
    hasBarrier: false,
    title: {
      en: 'Mission 5: Wet & Dry Sorting',
      te: 'మిషన్ 5: తడి & పొడి వేరుచేయడం',
    },
    tag: {
      en: 'SOURCE SORT',
      te: 'మూలం వద్ద వేరుచేత',
    },
    prompt: {
      en: 'A resident brings banana peels and clean plastic bottles to a Twin Smart Bin station. Which bins should they use?',
      te: 'ఒక పౌరుడు అరటిపండు తొక్కలు మరియు శుభ్రమైన ప్లాస్టిక్ సీసాలు తెచ్చారు. వాటిని ఏ బిన్లలో వేయాలి?',
    },
    options: {
      en: [
        'Green Wet bin for peels; Blue Dry bin for clean bottles',
        'Blue Dry bin for peels; Green Wet bin for bottles',
        'Put both items together in the Red Bio-Hazard bin',
        'Drop both items in one bag to save time',
      ],
      te: [
        'తొక్కలు ఆకుపచ్చ తడి బిన్‌లో; సీసాలు నీలం పొడి బిన్‌లో వేయాలి',
        'తొక్కలు నీలం బిన్‌లో; సీసాలు ఆకుపచ్చ బిన్‌లో వేయాలి',
        'రెండింటినీ కలిపి ఎరుపు బయో-హాజర్డ్ బిన్‌లో వేయాలి',
        'సమయం ఆదా కోసం రెండింటినీ ఒకే కవర్లో వేయాలి',
      ],
    },
    correctIndex: 0,
    feedbackCorrect: {
      en: 'Spot on! Green is for Wet compostables and Blue is for Dry recyclables.',
      te: 'అద్భుతం! ఆకుపచ్చ తడి చెత్తకు, నీలం పొడి రీసైకిల్ వ్యర్థాలకు ఉపయోగించాలి.',
    },
    feedbackWrong: {
      en: 'Remember: Green = Wet food peels, Blue = Dry clean plastic/paper!',
      te: 'గుర్తుంచుకోండి: ఆకుపచ్చ = తడి ఆహార వ్యర్థాలు, నీలం = పొడి రీసైకిల్ వస్తువులు!',
    },
    ecoBotHint: {
      en: 'Check color rules: Green handles organic food scraps; Blue handles clean recyclables.',
      te: 'రంగు నియమం చూడండి: ఆకుపచ్చ సేంద్రియ చెత్తకు, నీలం రీసైకిల్ వస్తువులకు.',
    },
    qrTelemetry: {
      binId: 'BIN-RES-05',
      qrHash: 'QR-512G-SRT',
      zoneEn: 'Lakeside Colony Hub',
      zoneTe: 'లేక్‌సైడ్ కాలనీ హబ్',
      fillPct: 76,
      weightKg: 48,
      wasteTypeEn: 'Wet + Dry Twin Station',
      wasteTypeTe: 'తడి + పొడి జంట స్టేషన్',
      lastScan: '10:30 AM',
      alertStatus: 'NORMAL',
      ruleEn: 'Green = Wet Organic • Blue = Dry Recyclable • Red = Bio/Special.',
      ruleTe: 'ఆకుపచ్చ = తడి చెత్త • నీలం = పొడి చెత్త • ఎరుపు = బయో/ప్రత్యేక వ్యర్థాలు.',
    },
  },
  {
    id: 6,
    hasBarrier: false,
    title: {
      en: 'Mission 6: E-Waste Safety',
      te: 'మిషన్ 6: ఇ-వ్యర్థాల భద్రత',
    },
    tag: {
      en: 'HAZARD SAFE',
      te: 'సురక్షిత తొలగింపు',
    },
    prompt: {
      en: 'Used lithium batteries and broken chargers were left at Block-C bins. How should the crew handle this e-waste?',
      te: 'బ్లాక్-సి వద్ద పాత బ్యాటరీలు, పగిలిన ఛార్జర్లు ఉన్నాయి. ఈ ఇ-వ్యర్థాలను సిబ్బంది ఎలా తరలించాలి?',
    },
    options: {
      en: [
        'Crush them inside a normal compactor truck',
        'Send to sealed E-Waste drop-off for safe recovery',
        'Toss them into the Green Wet compost bin',
        'Burn them behind the apartment fence',
      ],
      te: [
        'సాధారణ కాంపాక్టర్ ట్రక్‌లో నలిపేయాలి',
        'సురక్షిత రికవరీ కోసం సీల్డ్ ఇ-వేస్ట్ కేంద్రానికి పంపాలి',
        'ఆకుపచ్చ తడి కంపోస్ట్ బిన్‌లో వేయాలి',
        'అపార్ట్‌మెంట్ వెనుక కాల్చేయాలి',
      ],
    },
    correctIndex: 1,
    feedbackCorrect: {
      en: 'Safe choice! Batteries can spark in compactors—sealed e-waste bins protect everyone.',
      te: 'సురక్షిత నిర్ణయం! బ్యాటరీలను నలిపితే మంటలు రావచ్చు—ప్రత్యేక ఇ-వేస్ట్ కేంద్రమే సురక్షితం.',
    },
    feedbackWrong: {
      en: 'Never crush, burn, or compost batteries—use sealed E-Waste collection.',
      te: 'బ్యాటరీలను కాల్చడం లేదా కంపోస్ట్ చేయడం ప్రమాదం—సీల్డ్ ఇ-వేస్ట్ సేకరణే సరైనది.',
    },
    ecoBotHint: {
      en: 'Batteries contain chemicals and can catch fire if crushed. Look for sealed recovery!',
      te: 'బ్యాటరీలు నలిగితే ప్రమాదం. వాటిని సురక్షితంగా సీల్డ్ రీసైక్లింగ్ కేంద్రానికి పంపాలి.',
    },
    qrTelemetry: {
      binId: 'BIN-APT-08',
      qrHash: 'QR-609E-HAZ',
      zoneEn: 'Maple Heights Block C',
      zoneTe: 'మేపుల్ హైట్స్ బ్లాక్ సి',
      fillPct: 64,
      weightKg: 27,
      wasteTypeEn: 'E-Waste / Batteries',
      wasteTypeTe: 'ఇ-వ్యర్థాలు / బ్యాటరీలు',
      lastScan: '01:20 PM',
      alertStatus: 'WARNING',
      ruleEn: 'Isolate batteries & electronics in sealed E-Waste containers.',
      ruleTe: 'బ్యాటరీలు & ఎలక్ట్రానిక్స్‌ను ప్రత్యేక సీల్డ్ ఇ-వేస్ట్ డబ్బాల్లో ఉంచాలి.',
    },
  },
  {
    id: 7,
    hasBarrier: false,
    title: {
      en: 'Mission 7: Compost Loop',
      te: 'మిషన్ 7: కంపోస్ట్ చక్రం',
    },
    tag: {
      en: 'GREEN LOOP',
      te: 'హరిత చక్రం',
    },
    prompt: {
      en: 'A community kitchen generates 60 kg of clean vegetable scraps daily. What is the smartest zero-waste action?',
      te: 'కమ్యూనిటీ వంటశాల నుండి రోజుకు 60 kg కూరగాయల వ్యర్థాలు వస్తున్నాయి. ఉత్తమ జీరో-వేస్ట్ చర్య ఏది?',
    },
    options: {
      en: [
        'Truck all scraps to a distant mixed landfill',
        'Mix vegetable scraps with broken glass bottles',
        'Compost them into organic soil for city parks',
        'Bag them in heavy plastic and store indoors',
      ],
      te: [
        'దూరంగా ఉన్న మిక్స్‌డ్ డంపింగ్ యార్డ్‌కు పంపాలి',
        'పగిలిన గాజు సీసాలతో కలిపేయాలి',
        'నగర పార్కుల కోసం సేంద్రియ కంపోస్ట్ ఎరువుగా మార్చాలి',
        'ప్లాస్టిక్ సంచుల్లో కట్టి లోపల దాచాలి',
      ],
    },
    correctIndex: 2,
    feedbackCorrect: {
      en: 'Circular eco-win! Food scraps become rich compost that nourishes city trees.',
      te: 'అద్భుతమైన హరిత చక్రం! కూరగాయల వ్యర్థాలు పార్కు మొక్కలకు బలమైన ఎరువుగా మారతాయి.',
    },
    feedbackWrong: {
      en: 'Clean organic kitchen scraps should be composted, never sent to mixed landfills.',
      te: 'శుభ్రమైన వంటశాల వ్యర్థాలను ల్యాండ్‌ఫిల్‌కు కాకుండా కంపోస్ట్ ఎరువుగా మార్చాలి.',
    },
    ecoBotHint: {
      en: 'Clean vegetable scraps are 100% organic—think about how parks can reuse them!',
      te: 'కూరగాయల వ్యర్థాలు 100% సేంద్రియమైనవి—వాటిని పార్కులకు ఎలా ఉపయోగించవచ్చో ఆలోచించండి!',
    },
    qrTelemetry: {
      binId: 'BIN-KIT-02',
      qrHash: 'QR-744C-ORG',
      zoneEn: 'Civic Community Kitchen',
      zoneTe: 'సివిక్ కమ్యూనిటీ కిచెన్',
      fillPct: 84,
      weightKg: 60,
      wasteTypeEn: 'Pure Organic Scraps',
      wasteTypeTe: 'స్వచ్ఛమైన సేంద్రియ వ్యర్థాలు',
      lastScan: '02:10 PM',
      alertStatus: 'WARNING',
      ruleEn: 'Clean food & garden waste converts cleanly into park compost.',
      ruleTe: 'శుభ్రమైన ఆహార & తోట వ్యర్థాలు సులభంగా పార్క్ కంపోస్ట్‌గా మారతాయి.',
    },
  },
  {
    id: 8,
    hasBarrier: false,
    title: {
      en: 'Mission 8: Park Cleanup',
      te: 'మిషన్ 8: పార్క్ శుభ్రత',
    },
    tag: {
      en: 'WATER GUARD',
      te: 'నీటి రక్షణ',
    },
    prompt: {
      en: 'After a fair, park bins are 89% full and wind is blowing plastic wrappers toward the duck pond! What do you dispatch?',
      te: 'సంత తర్వాత పార్క్ బిన్లు 89% నిండి, ప్లాస్టిక్ కవర్లు గాలికి చెరువులోకి వెళ్తున్నాయి! వెంటనే ఏం పంపాలి?',
    },
    options: {
      en: [
        'Leave cleanup until next month’s holiday',
        'Blow wrappers into the bushes out of sight',
        'Wait for rain to wash the pond clean',
        'Dispatch a rapid crew with sorted Dry/Wet bags to clear pond & bins',
      ],
      te: [
        'వచ్చే నెల సెలవు వరకు వదిలేయాలి',
        'కనిపించకుండా పొదల్లోకి ఊదేయాలి',
        'వర్షం వచ్చి కడిగే వరకు వేచి ఉండాలి',
        'తడి/పొడి సంచులతో తక్షణ శుభ్రత బృందాన్ని పంపి చెరువు & బిన్లు క్లియర్ చేయాలి',
      ],
    },
    correctIndex: 3,
    feedbackCorrect: {
      en: 'Pond saved! Fast sorted cleanup keeps plastic out of city waterways.',
      te: 'చెరువు రక్షించబడింది! వేగవంతమైన శుభ్రతతో ప్లాస్టిక్ నీటిలో కలవకుండా ఆగింది.',
    },
    feedbackWrong: {
      en: 'Loose plastic near water must be collected immediately with sorted bags.',
      te: 'నీటి దగ్గర ఉన్న ప్లాస్టిక్‌ను వెంటనే తడి/పొడి సంచులతో సేకరించాలి.',
    },
    ecoBotHint: {
      en: 'Wind + plastic + pond is urgent! Pick rapid sorted collection before litter enters water.',
      te: 'గాలికి ప్లాస్టిక్ చెరువులో పడకముందే తక్షణ వేరుచేసిన సేకరణ పంపాలి.',
    },
    qrTelemetry: {
      binId: 'BIN-PRK-06',
      qrHash: 'QR-815P-WTR',
      zoneEn: 'Emerald Duck Pond Park',
      zoneTe: 'ఎమరాల్డ్ డక్ పాండ్ పార్క్',
      fillPct: 89,
      weightKg: 72,
      wasteTypeEn: 'Park Dry Litter + Food',
      wasteTypeTe: 'పార్క్ పొడి చెత్త + ఆహారం',
      lastScan: '05:30 PM',
      alertStatus: 'CRITICAL',
      ruleEn: 'Prioritize litter near ponds & drains to prevent waterway pollution.',
      ruleTe: 'చెరువులు, కాలువల దగ్గర ఉన్న ప్లాస్టిక్‌ను వెంటనే తొలగించాలి.',
    },
  },
  {
    id: 9,
    hasBarrier: false,
    title: {
      en: 'Mission 9: Collection Verification',
      te: 'మిషన్ 9: సేకరణ నిర్ధారణ',
    },
    tag: {
      en: 'QR AUDIT',
      te: 'QR తనిఖీ',
    },
    prompt: {
      en: 'A crew marked Tech Park bin "Collected", yet Smart Bin telemetry still shows 88% full and 80 kg weight!',
      te: 'సిబ్బంది టెక్ పార్క్ బిన్‌ను "క్లియర్ చేశాము" అని పెట్టారు, కానీ QR సెన్సార్ ఇంకా 88% ఫిల్, 80 kg చూపిస్తోంది!',
    },
    options: {
      en: [
        'Approve closure anyway to boost daily stats',
        'Reject closure and require physical empty + live QR rescan (<10%)',
        'Manually type 0 kg from the office computer',
        'Delete the Smart Bin from the city map',
      ],
      te: [
        'రోజువారీ లెక్కల కోసం టికెట్‌ను ఆమోదించాలి',
        'తిరస్కరించి, బిన్ ఖాళీ చేసి (<10%) లైవ్ QR రీస్కాన్ చేయించాలి',
        'ఆఫీసు కంప్యూటర్ నుండి బరువును 0 kg గా మార్చాలి',
        'నగర మ్యాప్ నుండి ఆ స్మార్ట్ బిన్‌ను తొలగించాలి',
      ],
    },
    correctIndex: 1,
    feedbackCorrect: {
      en: 'Audit passed! Only verify collection when weight drops and QR rescans <10%.',
      te: 'ఖచ్చితమైన తనిఖీ! బరువు తగ్గి <10% లైవ్ QR స్కాన్ వచ్చాకే టికెట్ క్లోజ్ చేయాలి.',
    },
    feedbackWrong: {
      en: 'Never trust unverified closures when sensors still show 88% full!',
      te: 'సెన్సార్ 88% చూపుతుంటే ఆమోదించకూడదు—లైవ్ QR రీస్కాన్ తప్పనిసరి.',
    },
    ecoBotHint: {
      en: 'Look at the telemetry: 88% full and 80 kg! How can HQ verify it was truly emptied?',
      te: 'టెలిమెట్రీ చూడండి: 88% ఫిల్, 80 kg! బిన్ నిజంగా ఖాళీ అయిందో ఎలా నిర్ధారించాలి?',
    },
    qrTelemetry: {
      binId: 'BIN-IND-12',
      qrHash: 'QR-882Z-AUD',
      zoneEn: 'Tech Park Eco Hub',
      zoneTe: 'టెక్ పార్క్ ఎకో హబ్',
      fillPct: 88,
      weightKg: 80,
      wasteTypeEn: 'Unverified Ticket',
      wasteTypeTe: 'నిర్ధారణ కాని టికెట్',
      lastScan: '08:12 AM (STALE)',
      alertStatus: 'MISMATCH',
      ruleEn: 'Valid closure requires <10% fill sensor AND fresh post-empty QR scan.',
      ruleTe: 'టికెట్ మూసివేయాలంటే <10% ఫిల్ మరియు కొత్త QR స్కాన్ తప్పనిసరి.',
    },
  },
  {
    id: 10,
    hasBarrier: false,
    title: {
      en: 'Mission 10: Final City Plan',
      te: 'మిషన్ 10: తుది నగర ప్రణాళిక',
    },
    tag: {
      en: 'CITY BLUEPRINT',
      te: 'నగర ప్రణాళిక',
    },
    prompt: {
      en: 'City Council wants a lasting Zero-Waste Rescue Plan uniting homes, Smart Bins, trucks, and plants. Which blueprint wins?',
      te: 'ఇళ్లు, స్మార్ట్ బిన్లు, ట్రక్కులు, ప్లాంట్లను కలిపే శాశ్వత జీరో-వేస్ట్ నగర ప్రణాళిక ఏది?',
    },
    options: {
      en: [
        'Dump all city waste mixed together in one landfill',
        'Run empty trucks hourly without QR sensors',
        'Source sorting (Wet/Dry/Bio), QR routes, composting & recycling',
        'Collect only plastic and leave wet waste on streets',
      ],
      te: [
        'చెత్తనంతా కలిపి ఒకే ఓపెన్ డంపింగ్ యార్డ్‌లో పోయాలి',
        'QR సెన్సార్లు లేకుండా గంటకోసారి ఖాళీ ట్రక్కులు నడపాలి',
        'ఇంటి వద్దే తడి/పొడి/బయో వేరుచేత, QR రూట్లు, కంపోస్ట్ & రీసైక్లింగ్',
        'ప్లాస్టిక్ మాత్రమే తీసి తడి చెత్తను వీధుల్లో వదిలేయాలి',
      ],
    },
    correctIndex: 2,
    feedbackCorrect: {
      en: 'Master City Planner! Source sorting + QR routes + compost & recycling build a clean future.',
      te: 'అద్భుత ప్రణాళిక! వేరుచేత + QR రూట్లు + కంపోస్ట్ & రీసైక్లింగ్ నగరాన్ని కాపాడతాయి.',
    },
    feedbackWrong: {
      en: 'Sustainable cities unite source sorting, QR routing, composting, and recycling.',
      te: 'శాశ్వత శుభ్రతకు వేరుచేత, QR ట్రాకింగ్, కంపోస్ట్ & రీసైక్లింగ్ అన్నీ కలిసి ఉండాలి.',
    },
    ecoBotHint: {
      en: 'A true zero-waste plan combines ALL 4 pillars: sorting, QR routing, composting, and recycling.',
      te: 'ఉత్తమ ప్రణాళికలో 4 అంశాలు ఉండాలి: వేరుచేత, QR రూట్లు, కంపోస్టింగ్, రీసైక్లింగ్.',
    },
    qrTelemetry: {
      binId: 'CITY-GRID-ALL',
      qrHash: 'QR-001M-HUB',
      zoneEn: 'Municipal Eco Command',
      zoneTe: 'మున్సిపల్ ఎకో కమాండ్',
      fillPct: 48,
      weightKg: 320,
      wasteTypeEn: 'Segregated Wet / Dry / Bio',
      wasteTypeTe: 'వేరుచేసిన తడి / పొడి / బయో',
      lastScan: 'LIVE SYNC',
      alertStatus: 'NORMAL',
      ruleEn: 'Green = Wet Compost • Blue = Dry Recycle • Red = Bio Safe Disposal.',
      ruleTe: 'ఆకుపచ్చ = తడి కంపోస్ట్ • నీలం = పొడి రీసైకిల్ • ఎరుపు = బయో సురక్షిత తొలగింపు.',
    },
  },
];

export const SAMPLE_SMART_BINS: SmartBinTelemetry[] = [
  {
    binId: 'BIN-WET-01',
    qrHash: 'QR-104G-WET',
    zoneEn: 'Greenfield Organic Market',
    zoneTe: 'గ్రీన్‌ఫీల్డ్ సేంద్రియ మార్కెట్',
    fillPct: 74,
    weightKg: 89,
    wasteTypeEn: 'Wet Organic (Compost)',
    wasteTypeTe: 'తడి సేంద్రియ వ్యర్థాలు',
    lastScan: '10:20 AM',
    alertStatus: 'WARNING',
    ruleEn: 'Green Lid: Food scraps, peels & garden leaves go to compost plants.',
    ruleTe: 'ఆకుపచ్చ బిన్: ఆహార వ్యర్థాలు, తొక్కలు & ఆకులు కంపోస్ట్ కోసం పంపాలి.',
  },
  {
    binId: 'BIN-DRY-02',
    qrHash: 'QR-209B-DRY',
    zoneEn: 'Civic Library Plaza',
    zoneTe: 'సివిక్ లైబ్రరీ ప్లాజా',
    fillPct: 42,
    weightKg: 31,
    wasteTypeEn: 'Dry Recyclables',
    wasteTypeTe: 'పొడి రీసైకిల్ వ్యర్థాలు',
    lastScan: '11:05 AM',
    alertStatus: 'NORMAL',
    ruleEn: 'Blue Lid: Clean paper, cardboard, cans & PET bottles enter recycling.',
    ruleTe: 'నీలం బిన్: పేపర్, కార్డ్‌బోర్డ్, డబ్బాలు & ప్లాస్టిక్ సీసాలు రీసైకిల్ అవుతాయి.',
  },
  {
    binId: 'BIN-BIO-03',
    qrHash: 'QR-311R-BIO',
    zoneEn: 'Community Health Clinic',
    zoneTe: 'కమ్యూనిటీ ఆరోగ్య క్లినిక్',
    fillPct: 92,
    weightKg: 54,
    wasteTypeEn: 'Bio-Hazard / Special',
    wasteTypeTe: 'బయో-హాజర్డ్ / ప్రత్యేక వ్యర్థాలు',
    lastScan: '09:55 AM',
    alertStatus: 'CRITICAL',
    ruleEn: 'Red Seal: Medical/e-waste requires sealed priority dispatch—never mix!',
    ruleTe: 'ఎరుపు బిన్: వైద్య/ఇ-వ్యర్థాలను ఎప్పుడూ ఇతర చెత్తలో కలపకుండా ప్రత్యేకంగా పంపాలి.',
  },
];

export type EcoBotTopic =
  | 'hint'
  | 'howto'
  | 'scoring'
  | 'sorting'
  | 'missions';

export function getEcoBotReply(
  topic: EcoBotTopic,
  lang: Lang,
  activeMission: MissionDef | null,
): string {
  if (topic === 'hint') {
    if (activeMission) {
      return activeMission.ecoBotHint[lang];
    }
    return lang === 'en'
      ? 'Start a run to get live non-spoiler hints for all 10 city waste missions! Always check the Smart Bin QR fill % and waste type first.'
      : 'ఆట ప్రారంభించి 10 నగర వ్యర్థ మిషన్లకు నాన్-స్పాయిలర్ హింట్లు పొందండి! ముందుగా స్మార్ట్ బిన్ QR ఫిల్ % మరియు వ్యర్థాల రకాన్ని చూడండి.';
  }

  if (topic === 'howto') {
    return lang === 'en'
      ? 'HOW TO PLAY: 1) Enter your Ranger name & tap Start. 2) Complete 10 missions while the upward Stop Clock tracks your time. 3) Tap/Click choice 1-4 (or press keys 1-4). Choices lock immediately on submit!'
      : 'ఆడే విధానం: 1) పేరు రాసి స్టార్ట్ నొక్కండి. 2) 10 మిషన్లను పూర్తి చేయండి; స్టాప్ క్లాక్ మీ సమయాన్ని పైకి లెక్కిస్తుంది. 3) 1-4 ఆప్షన్లలో సరైనది ఎంచుకోండి. ఎంచుకున్న వెంటనే లాక్ అవుతుంది!';
  }

  if (topic === 'scoring') {
    return lang === 'en'
      ? 'SCORING (100 PTS TOTAL): All 10 missions award +10 PTS each (10 x 10 = 100 PTS max). Wrong answers give 0 PTS, and the Stop Clock has no countdown limit. Score 70+ PTS to win the Golden City Trophy!'
      : 'స్కోరింగ్ (మొత్తం 100 పాయింట్లు): 10 మిషన్లలో ప్రతిదానికి +10 పాయింట్లు (10 x 10 = 100). తప్పు సమాధానాలకు 0 పాయింట్లు. 70+ పాయింట్లు సాధిస్తే గోల్డెన్ సిటీ ట్రోఫీ గెలుస్తారు!';
  }

  if (topic === 'sorting') {
    return lang === 'en'
      ? 'WASTE GUIDE: Green = Wet organic (food/leaves -> compost). Blue = Dry recyclables (paper/metal/plastic). Red = Bio-Hazard & E-Waste (sealed priority dispatch). QR codes track fill %, weight, and live collection!'
      : 'చెత్త గైడ్: ఆకుపచ్చ = తడి చెత్త (కంపోస్ట్). నీలం = పొడి చెత్త (రీసైక్లింగ్). ఎరుపు = బయో & ఇ-వ్యర్థాలు (ప్రత్యేక సీల్డ్ ట్రక్). QR కోడ్ ద్వారా బరువు, ఫిల్ % నిర్ధారణ జరుగుతుంది!';
  }

  return lang === 'en'
    ? '10 MISSIONS (10 PTS EACH): 1) Priority Dispatch, 2) Vehicle Delay, 3) Road Blockage, 4) Repeated Reports, 5) Wet & Dry Sorting, 6) E-Waste Safety, 7) Compost Loop, 8) Park Cleanup, 9) QR Audit, 10) Final City Plan.'
    : '10 మిషన్లు (ఒక్కోటి 10 పాయింట్లు): 1) ప్రాధాన్యత డిస్పాచ్, 2) వాహన ఆలస్యం, 3) రోడ్డు అడ్డంకి, 4) పునరావృత ఫిర్యాదులు, 5) తడి & పొడి వేరుచేత, 6) ఇ-వ్యర్థాల భద్రత, 7) కంపోస్ట్ చక్రం, 8) పార్క్ శుభ్రత, 9) QR తనిఖీ, 10) తుది నగర ప్రణాళిక.';
}
