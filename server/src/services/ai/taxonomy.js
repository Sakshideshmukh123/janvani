/**
 * Complaint taxonomy used by both AI paths.
 *
 * Each category maps to exactly one department, so the department is always derived
 * deterministically from the category (an LLM can never route to a non-existent department).
 *
 * keywords: [term, weight]. Latin terms match at a word start (so "pothole" also matches
 * "potholes"); Devanagari terms match as substrings, which tolerates Marathi/Hindi inflection
 * ("कचर" matches कचरा, कचऱ्याचा, कचरे). Weight 3 = decisive phrase, 2 = strong, 1 = weak hint.
 *
 * baseScore / defaultSafety feed the priority matrix (see config/priorityRules.js).
 */
export const CATEGORIES = [
  // ---------------- Solid Waste Management ----------------
  {
    code: 'garbage_accumulation',
    department: 'solid_waste',
    baseScore: 30,
    defaultSafety: 'none',
    label: { en: 'Garbage Accumulation', mr: 'कचऱ्याचा ढीग', hi: 'कूड़े का ढेर' },
    keywords: [
      ['garbage', 2], ['trash', 2], ['rubbish', 2], ['litter', 2], ['waste', 1], ['dumping', 2], ['dumped', 2],
      ['debris', 1], ['heap', 1], ['pile of', 1], ['dustbin', 2], ['bin is full', 2], ['overflowing bin', 3],
      ['कचर', 2], ['ढीग', 1], ['उकिरडा', 2], ['कुंडी', 1],
      ['कूड', 2], ['कूडे', 2], ['ढेर', 1], ['कूड़ेदान', 2],
    ],
    suggestedAction: {
      en: 'Send a sanitation crew to clear the waste and disinfect the spot.',
      mr: 'कचरा उचलण्यासाठी स्वच्छता पथक पाठवा आणि जागा निर्जंतुक करा.',
      hi: 'कूड़ा हटाने के लिए सफाई दल भेजें और स्थान को कीटाणुरहित करें।',
    },
  },
  {
    code: 'missed_collection',
    department: 'solid_waste',
    baseScore: 25,
    defaultSafety: 'none',
    label: { en: 'Missed Garbage Collection', mr: 'घंटागाडी आली नाही', hi: 'कूड़ा गाड़ी नहीं आई' },
    keywords: [
      ['garbage truck', 3], ['garbage van', 3], ['garbage vehicle', 3], ['not collected', 3], ['no collection', 3],
      ['collection vehicle', 3], ['door to door', 2], ['ghanta gadi', 3], ['ghantagadi', 3],
      ['घंटागाडी', 3], ['घंटा गाडी', 3], ['कचरा गाडी', 3], ['कचरागाडी', 3], ['कचरा उचलला नाही', 3], ['उचलला जात नाही', 2],
      ['कूडा गाडी', 3], ['कचरा गाडी नहीं', 3], ['कूड़ा उठाया नहीं', 3], ['कचरा उठाया नहीं', 3], ['नहीं उठाया', 2],
    ],
    suggestedAction: {
      en: 'Check the collection route schedule and dispatch the collection vehicle.',
      mr: 'घंटागाडीचे वेळापत्रक तपासा आणि वाहन पाठवा.',
      hi: 'कूड़ा संग्रह मार्ग की समय-सारिणी जांचें और वाहन भेजें।',
    },
  },
  {
    code: 'garbage_burning',
    department: 'solid_waste',
    baseScore: 35,
    defaultSafety: 'medium',
    label: { en: 'Garbage Burning', mr: 'कचरा जाळणे', hi: 'कूड़ा जलाना' },
    keywords: [
      ['burning garbage', 3], ['garbage burning', 3], ['burning waste', 3], ['waste burning', 3], ['burning trash', 3],
      ['garbage is burning', 3], ['set fire to garbage', 3], ['garbage on fire', 3], ['smoke from garbage', 3],
      ['कचरा जाळ', 3], ['कचरा जळत', 3], ['कचर्याला आग', 3], ['कचऱ्याला आग', 3],
      ['कूड़ा जला', 3], ['कचरा जला', 3], ['कूड़े में आग', 3], ['कचरे में आग', 3], ['कूडा जला', 3],
    ],
    suggestedAction: {
      en: 'Extinguish the fire, clear the burnt waste and identify the source of dumping.',
      mr: 'आग विझवा, जळालेला कचरा हटवा आणि कचरा टाकणाऱ्यांचा शोध घ्या.',
      hi: 'आग बुझाएं, जला हुआ कूड़ा हटाएं और कूड़ा फेंकने वालों की पहचान करें।',
    },
  },

  // ---------------- Water Supply & Sewerage ----------------
  {
    code: 'water_leakage',
    department: 'water_sewerage',
    baseScore: 35,
    defaultSafety: 'low',
    label: { en: 'Water Pipeline Leakage', mr: 'जलवाहिनी गळती', hi: 'पानी की पाइपलाइन में रिसाव' },
    keywords: [
      ['pipeline', 2], ['pipe burst', 3], ['burst pipe', 3], ['pipeline burst', 3], ['leak', 3], ['water wastage', 3],
      ['water is flowing', 2], ['water flowing', 2], ['water main', 2], ['broken pipe', 3], ['tap leaking', 3],
      ['पाईपलाईन', 3], ['पाइपलाइन', 3], ['जलवाहिनी', 3], ['पाईप', 2], ['गळती', 3], ['गळत', 2], ['फुटली', 2],
      ['फुटलेली', 2], ['पाणी वाहत', 3], ['पाणी वाया', 3],
      ['पाइप', 2], ['लीक', 3], ['रिसाव', 3], ['पानी बह', 3], ['पानी बर्बाद', 3], ['फट गई', 2], ['फटी', 2],
    ],
    suggestedAction: {
      en: 'Isolate the affected line, repair the leak and restore normal supply.',
      mr: 'बाधित जलवाहिनी बंद करून गळती दुरुस्त करा आणि पाणीपुरवठा सुरळीत करा.',
      hi: 'प्रभावित लाइन बंद करें, रिसाव ठीक करें और सामान्य आपूर्ति बहाल करें।',
    },
  },
  {
    code: 'no_water_supply',
    department: 'water_sewerage',
    baseScore: 35,
    defaultSafety: 'none',
    label: { en: 'Water Supply Disruption', mr: 'पाणीपुरवठा खंडित', hi: 'जल आपूर्ति बाधित' },
    keywords: [
      ['no water', 3], ['water supply', 2], ['not getting water', 3], ['water not coming', 3], ['low water pressure', 3],
      ['low pressure', 2], ['water shortage', 3], ['dry taps', 3], ['no drinking water', 3],
      ['पाणी येत नाही', 3], ['पाणी आले नाही', 3], ['पाणी आलं नाही', 3], ['पाणीपुरवठा', 3], ['पाणी पुरवठा', 3],
      ['नळाला पाणी', 3], ['पाणीटंचाई', 3], ['पाणी टंचाई', 3], ['कमी दाबाने', 2],
      ['पानी नहीं आ', 3], ['पानी नहीं', 2], ['जल आपूर्ति', 3], ['पानी की सप्लाई', 3], ['पानी की कमी', 3], ['नल में पानी', 3],
    ],
    suggestedAction: {
      en: 'Check valves and supply schedule for the area; arrange a tanker if the outage continues.',
      mr: 'परिसरातील व्हॉल्व्ह व वेळापत्रक तपासा; पुरवठा खंडित राहिल्यास टँकरची व्यवस्था करा.',
      hi: 'क्षेत्र के वाल्व और आपूर्ति समय जांचें; आपूर्ति बंद रहने पर टैंकर की व्यवस्था करें।',
    },
  },
  {
    code: 'contaminated_water',
    department: 'water_sewerage',
    baseScore: 40,
    defaultSafety: 'medium',
    label: { en: 'Contaminated Water Supply', mr: 'दूषित पाणीपुरवठा', hi: 'दूषित जल आपूर्ति' },
    keywords: [
      ['dirty water', 3], ['contaminated', 3], ['muddy water', 3], ['smelly water', 3], ['foul smelling water', 3],
      ['yellow water', 3], ['brown water', 3], ['sewage mixed', 3], ['unsafe drinking water', 3],
      ['गढूळ', 3], ['दूषित पाणी', 3], ['दुर्गंधीयुक्त पाणी', 3], ['घाण पाणी', 3], ['अशुद्ध पाणी', 3], ['पिवळे पाणी', 3],
      ['गंदा पानी', 3], ['दूषित पानी', 3], ['बदबूदार पानी', 3], ['मटमैला', 3], ['पीला पानी', 3],
    ],
    suggestedAction: {
      en: 'Test water samples, locate the contamination point and advise residents to boil water meanwhile.',
      mr: 'पाण्याचे नमुने तपासा, दूषित होण्याचे ठिकाण शोधा आणि तोपर्यंत पाणी उकळून पिण्याचा सल्ला द्या.',
      hi: 'पानी के नमूने जांचें, दूषण का स्रोत खोजें और तब तक निवासियों को पानी उबालकर पीने की सलाह दें।',
    },
  },
  {
    code: 'sewage_overflow',
    department: 'water_sewerage',
    baseScore: 35,
    defaultSafety: 'low',
    label: { en: 'Drainage / Sewage Overflow', mr: 'गटार / ड्रेनेज तुंबणे', hi: 'नाली / सीवर ओवरफ्लो' },
    keywords: [
      ['sewage', 3], ['sewer', 3], ['drainage', 3], ['drain', 2], ['gutter', 2], ['nala', 2], ['nullah', 2],
      ['choked', 2], ['blocked drain', 3], ['overflow', 1], ['waterlogging', 2], ['water logging', 2],
      ['गटार', 3], ['ड्रेनेज', 3], ['सांडपाणी', 3], ['मैलापाणी', 3], ['तुंबल', 2], ['तुंबले', 2], ['नाला', 2], ['चेंबर', 1],
      ['नाली', 3], ['सीवर', 3], ['गटर', 3], ['चोक', 2], ['उफन', 2], ['जलभराव', 2],
    ],
    suggestedAction: {
      en: 'Send the drainage team to clear the blockage and clean the overflow area.',
      mr: 'ड्रेनेज पथक पाठवून अडथळा दूर करा आणि परिसर स्वच्छ करा.',
      hi: 'नाली विभाग की टीम भेजकर रुकावट हटाएं और क्षेत्र की सफाई करें।',
    },
  },
  {
    code: 'open_manhole',
    department: 'water_sewerage',
    baseScore: 40,
    defaultSafety: 'high',
    label: { en: 'Open / Damaged Manhole', mr: 'उघडे मॅनहोल', hi: 'खुला मैनहोल' },
    keywords: [
      ['open manhole', 3], ['manhole cover', 3], ['uncovered manhole', 3], ['manhole is open', 3], ['missing cover', 2],
      ['broken manhole', 3], ['manhole', 1],
      ['मॅनहोल', 2], ['मेनहोल', 2], ['झाकण नाही', 3], ['झाकण तुटल', 3], ['उघडे चेंबर', 3], ['चेंबरचे झाकण', 3], ['उघडं चेंबर', 3],
      ['मैनहोल', 2], ['ढक्कन नहीं', 3], ['ढक्कन टूट', 3], ['खुला गटर', 3], ['खुला मैनहोल', 3],
    ],
    suggestedAction: {
      en: 'Barricade the manhole immediately and replace the cover.',
      mr: 'मॅनहोलभोवती तातडीने बॅरिकेड लावा आणि झाकण बसवा.',
      hi: 'मैनहोल के चारों ओर तुरंत बैरिकेड लगाएं और ढक्कन बदलें।',
    },
  },

  // ---------------- Roads & Infrastructure ----------------
  {
    code: 'pothole',
    department: 'roads',
    baseScore: 25,
    defaultSafety: 'low',
    label: { en: 'Pothole', mr: 'रस्त्यावरील खड्डा', hi: 'सड़क में गड्ढा' },
    keywords: [
      ['pothole', 3], ['pot hole', 3], ['crater', 2], ['pit on the road', 3], ['hole in the road', 3],
      ['खड्डा', 3], ['खड्डे', 3], ['खड्ड्या', 3], ['खड्यां', 3], ['खड्डयां', 3],
      ['गड्ढा', 3], ['गड्ढे', 3], ['गढ्ढा', 3], ['गड्डा', 3],
    ],
    suggestedAction: {
      en: 'Inspect the stretch and fill the pothole; mark it for safety until repaired.',
      mr: 'रस्त्याची पाहणी करून खड्डा बुजवा; दुरुस्तीपर्यंत सुरक्षेसाठी खूण करा.',
      hi: 'सड़क का निरीक्षण कर गड्ढा भरें; मरम्मत तक सुरक्षा के लिए चिह्नित करें।',
    },
  },
  {
    code: 'damaged_road',
    department: 'roads',
    baseScore: 25,
    defaultSafety: 'low',
    label: { en: 'Damaged Road Surface', mr: 'खराब रस्ता', hi: 'टूटी सड़क' },
    keywords: [
      ['broken road', 3], ['road is broken', 3], ['road damaged', 3], ['damaged road', 3], ['road condition', 2],
      ['uneven road', 3], ['road has caved', 3], ['road caved', 3], ['road repair', 2], ['speed breaker', 2], ['road', 1],
      ['रस्ता खराब', 3], ['रस्त्याची दुरवस्था', 3], ['रस्ता खचला', 3], ['रस्ता उखडला', 3], ['डांबर', 2], ['रस्त्याचे काम', 2], ['गतिरोधक', 2],
      ['सड़क टूट', 3], ['टूटी सड़क', 3], ['सड़क खराब', 3], ['सड़क धंस', 3], ['सड़क की हालत', 3], ['स्पीड ब्रेकर', 2],
    ],
    suggestedAction: {
      en: 'Survey the damaged section and schedule resurfacing or patch repair.',
      mr: 'खराब भागाची पाहणी करून डांबरीकरण किंवा दुरुस्तीचे नियोजन करा.',
      hi: 'क्षतिग्रस्त हिस्से का सर्वे करें और मरम्मत या नया डामरीकरण निर्धारित करें।',
    },
  },
  {
    code: 'fallen_tree',
    department: 'roads',
    baseScore: 35,
    defaultSafety: 'medium',
    label: { en: 'Fallen Tree / Obstruction', mr: 'झाड पडले / अडथळा', hi: 'गिरा हुआ पेड़ / रुकावट' },
    keywords: [
      ['fallen tree', 3], ['tree fell', 3], ['tree has fallen', 3], ['tree collapsed', 3], ['uprooted', 3],
      ['branch fell', 3], ['tree branch', 2], ['blocking the road', 2],
      ['झाड पडल', 3], ['झाड कोसळ', 3], ['झाड उन्मळ', 3], ['फांदी', 2], ['झाडाची फांदी', 3],
      ['पेड़ गिर', 3], ['पेड़ की डाल', 3], ['डाली गिर', 3], ['पेड उखड', 3], ['पेड़ उखड़', 3],
    ],
    suggestedAction: {
      en: 'Clear the obstruction and check nearby trees and wires for further risk.',
      mr: 'अडथळा दूर करा आणि आसपासची झाडे व तारा तपासा.',
      hi: 'रुकावट हटाएं और आसपास के पेड़ों व तारों की जांच करें।',
    },
  },
  {
    code: 'footpath_structure',
    department: 'roads',
    baseScore: 25,
    defaultSafety: 'low',
    label: { en: 'Footpath / Structure Damage', mr: 'पदपथ / बांधकाम नुकसान', hi: 'फुटपाथ / संरचना क्षति' },
    keywords: [
      ['footpath', 3], ['pavement', 2], ['sidewalk', 3], ['bridge', 2], ['wall collapse', 3], ['divider', 2],
      ['railing', 2], ['retaining wall', 3], ['paver blocks', 3],
      ['फूटपाथ', 3], ['फुटपाथ', 3], ['पदपथ', 3], ['पूल', 2], ['भिंत कोसळ', 3], ['दुभाजक', 2], ['कठडा', 2],
      ['पुल टूट', 3], ['पुलिया', 2], ['दीवार गिर', 3], ['डिवाइडर', 2], ['रेलिंग', 2],
    ],
    suggestedAction: {
      en: 'Inspect the structure for stability and schedule repair.',
      mr: 'बांधकामाची स्थिरता तपासा आणि दुरुस्तीचे नियोजन करा.',
      hi: 'संरचना की मजबूती जांचें और मरम्मत निर्धारित करें।',
    },
  },

  // ---------------- Electrical & Lighting ----------------
  {
    code: 'streetlight_outage',
    department: 'electrical',
    baseScore: 20,
    defaultSafety: 'none',
    label: { en: 'Street Light Not Working', mr: 'पथदिवा बंद', hi: 'स्ट्रीट लाइट बंद' },
    keywords: [
      ['street light', 3], ['streetlight', 3], ['street lamp', 3], ['lamp post', 3], ['light pole', 3],
      ['lights are off', 2], ['light not working', 3], ['dark at night', 2], ['no lights', 2],
      ['पथदिव', 3], ['स्ट्रीट लाईट', 3], ['स्ट्रीटलाईट', 3], ['दिवे बंद', 3], ['दिवा बंद', 3], ['लाईट बंद', 2], ['अंधार', 2],
      ['स्ट्रीट लाइट', 3], ['स्ट्रीटलाइट', 3], ['खंभे की लाइट', 3], ['लाइट बंद', 2], ['बत्ती', 2], ['अंधेरा', 2],
    ],
    suggestedAction: {
      en: 'Send a lineman to inspect and repair the street light.',
      mr: 'पथदिवा तपासून दुरुस्त करण्यासाठी लाईनमन पाठवा.',
      hi: 'स्ट्रीट लाइट जांचने और ठीक करने के लिए लाइनमैन भेजें।',
    },
  },
  {
    code: 'live_wire_hazard',
    department: 'electrical',
    baseScore: 40,
    defaultSafety: 'high',
    label: { en: 'Exposed / Hanging Live Wire', mr: 'उघड्या / लोंबकळणाऱ्या विजेच्या तारा', hi: 'खुले / लटकते बिजली के तार' },
    keywords: [
      ['live wire', 3], ['hanging wire', 3], ['wires are hanging', 3], ['wire hanging', 3], ['exposed wire', 3],
      ['naked wire', 3], ['electric wire', 3], ['electrical wire', 3], ['loose wire', 3], ['sparking', 3],
      ['electric shock', 3], ['electrocut', 3], ['wire', 1],
      ['विजेच्या तार', 3], ['विजेची तार', 3], ['उघड्या तार', 3], ['तारा लोंबकळ', 3], ['लोंबकळ', 2], ['करंट', 3], ['शॉक', 3],
      ['वायर', 2], ['ठिणग्या', 3],
      ['बिजली के तार', 3], ['बिजली का तार', 3], ['नंगे तार', 3], ['खुले तार', 3], ['तार लटक', 3], ['लटकते तार', 3],
      ['झटका', 2], ['स्पार्किंग', 3], ['तार', 1],
    ],
    suggestedAction: {
      en: 'Cut power to the line, cordon off the area and secure the wires immediately.',
      mr: 'त्या लाईनचा वीजपुरवठा बंद करा, परिसर सुरक्षित करा आणि तारा तातडीने व्यवस्थित करा.',
      hi: 'लाइन की बिजली बंद करें, क्षेत्र को घेरें और तारों को तुरंत सुरक्षित करें।',
    },
  },
  {
    code: 'transformer_fault',
    department: 'electrical',
    baseScore: 35,
    defaultSafety: 'medium',
    label: { en: 'Transformer / Power Fault', mr: 'ट्रान्सफॉर्मर / वीज बिघाड', hi: 'ट्रांसफार्मर / बिजली खराबी' },
    keywords: [
      ['transformer', 3], ['dp box', 3], ['electric pole', 2], ['power cut', 2], ['no electricity', 2], ['power outage', 2],
      ['ट्रान्सफॉर्मर', 3], ['ट्रान्सफार्मर', 3], ['डीपी', 2], ['विजेचा खांब', 2], ['वीज नाही', 2], ['वीजपुरवठा खंडित', 2],
      ['ट्रांसफार्मर', 3], ['ट्रांसफॉर्मर', 3], ['बिजली का खंभा', 2], ['बिजली नहीं', 2], ['बिजली गुल', 2],
    ],
    suggestedAction: {
      en: 'Inspect the transformer or pole and coordinate repair with the power utility.',
      mr: 'ट्रान्सफॉर्मर किंवा खांबाची तपासणी करा आणि वीज कंपनीशी समन्वय साधा.',
      hi: 'ट्रांसफार्मर या खंभे की जांच करें और बिजली कंपनी से समन्वय करें।',
    },
  },

  // ---------------- Public Health & Sanitation ----------------
  {
    code: 'mosquito_breeding',
    department: 'public_health',
    baseScore: 30,
    defaultSafety: 'low',
    label: { en: 'Mosquito Breeding / Stagnant Water', mr: 'डासांची पैदास / साचलेले पाणी', hi: 'मच्छर पनपना / रुका हुआ पानी' },
    keywords: [
      ['mosquito', 3], ['stagnant water', 3], ['dengue', 3], ['malaria', 3], ['larvae', 3], ['breeding', 2],
      ['डास', 3], ['साचलेले पाणी', 3], ['साचलेलं पाणी', 3], ['पाणी साचल', 3], ['डेंग्यू', 3], ['मलेरिया', 3],
      ['मच्छर', 3], ['रुका हुआ पानी', 3], ['जमा पानी', 3], ['पानी जमा', 3], ['डेंगू', 3],
    ],
    suggestedAction: {
      en: 'Drain the stagnant water and arrange fogging / anti-larval spraying.',
      mr: 'साचलेले पाणी काढा आणि धूरफवारणी / अळीनाशक फवारणी करा.',
      hi: 'रुका हुआ पानी निकालें और फॉगिंग / लार्वा-रोधी छिड़काव कराएं।',
    },
  },
  {
    code: 'dead_animal',
    department: 'public_health',
    baseScore: 30,
    defaultSafety: 'low',
    label: { en: 'Dead Animal Removal', mr: 'मृत जनावर हटवणे', hi: 'मृत पशु हटाना' },
    keywords: [
      ['dead animal', 3], ['dead dog', 3], ['dead cat', 3], ['dead cow', 3], ['dead pig', 3], ['carcass', 3],
      ['dead body of', 3], ['rotting', 2],
      ['मृत जनावर', 3], ['मेलेल', 3], ['मृत कुत्र', 3], ['मेलेलं', 3], ['सडलेल', 2], ['मृत', 1],
      ['मरा हुआ', 3], ['मरे हुए', 3], ['मरी हुई', 3], ['मृत जानवर', 3], ['मृत कुत्त', 3],
    ],
    suggestedAction: {
      en: 'Arrange removal of the carcass and disinfect the area.',
      mr: 'मृत जनावर हटवण्याची व्यवस्था करा आणि परिसर निर्जंतुक करा.',
      hi: 'मृत पशु को हटाने की व्यवस्था करें और क्षेत्र को कीटाणुरहित करें।',
    },
  },
  {
    code: 'public_toilet',
    department: 'public_health',
    baseScore: 20,
    defaultSafety: 'none',
    label: { en: 'Public Toilet Hygiene', mr: 'सार्वजनिक स्वच्छतागृह', hi: 'सार्वजनिक शौचालय की स्वच्छता' },
    keywords: [
      ['public toilet', 3], ['toilet', 2], ['urinal', 3], ['washroom', 2], ['restroom', 2],
      ['शौचालय', 3], ['स्वच्छतागृह', 3], ['मुतारी', 3],
      ['सार्वजनिक शौचालय', 3], ['पेशाबघर', 3], ['मूत्रालय', 3],
    ],
    suggestedAction: {
      en: 'Schedule cleaning and check water supply and fixtures at the facility.',
      mr: 'स्वच्छतागृहाची स्वच्छता करा आणि पाणी व सुविधा तपासा.',
      hi: 'शौचालय की सफाई कराएं और पानी व सुविधाओं की जांच करें।',
    },
  },
  {
    code: 'stray_animals',
    department: 'public_health',
    baseScore: 25,
    defaultSafety: 'medium',
    label: { en: 'Stray Animal Menace', mr: 'भटक्या प्राण्यांचा उपद्रव', hi: 'आवारा पशुओं का आतंक' },
    keywords: [
      ['stray dog', 3], ['dog bite', 3], ['stray cattle', 3], ['stray animal', 3], ['monkey menace', 3], ['dogs chasing', 3],
      ['भटकी कुत्री', 3], ['भटके कुत्रे', 3], ['भटक्या कुत्र', 3], ['कुत्रा चावला', 3], ['कुत्र्यांचा त्रास', 3], ['मोकाट', 3],
      ['आवारा कुत्त', 3], ['कुत्ते ने काट', 3], ['आवारा पशु', 3], ['आवारा जानवर', 3],
    ],
    suggestedAction: {
      en: 'Inform the animal control team for capture, vaccination and sterilisation.',
      mr: 'पकड, लसीकरण व निर्बीजीकरणासाठी प्राणी नियंत्रण पथकाला कळवा.',
      hi: 'पकड़ने, टीकाकरण और नसबंदी के लिए पशु नियंत्रण दल को सूचित करें।',
    },
  },
];

export const UNKNOWN_CATEGORY = {
  code: 'unclassified',
  department: null,
  baseScore: 15,
  defaultSafety: 'none',
  label: { en: 'Needs Manual Review', mr: 'मानवी तपासणी आवश्यक', hi: 'मैनुअल समीक्षा आवश्यक' },
  keywords: [],
  suggestedAction: {
    en: 'Review the complaint manually and route it to the correct department.',
    mr: 'तक्रार स्वतः तपासा आणि योग्य विभागाकडे पाठवा.',
    hi: 'शिकायत की स्वयं समीक्षा करें और सही विभाग को भेजें।',
  },
};

export const CATEGORY_CODES = CATEGORIES.map((c) => c.code);

export function getCategory(code) {
  return CATEGORIES.find((c) => c.code === code) ?? UNKNOWN_CATEGORY;
}

/**
 * Signals that are independent of category. Each feeds one factor of the priority matrix.
 *  safety:   raises the safety risk level (value = level)
 *  severity: intensity words ("burst", "huge", "flowing")
 *  vulnerable: sensitive locations or people (schools, hospitals, children)
 *  wideArea: the problem affects many people
 */
export const SIGNALS = {
  safety: [
    ['electrocut', 'high'], ['electric shock', 'high'], ['live wire', 'high'], ['sparking', 'high'], ['collapse', 'high'],
    ['gas leak', 'high'], ['fell into', 'high'], ['accident', 'high'], ['injured', 'high'], ['injury', 'high'],
    ['fire', 'medium'], ['dangerous', 'medium'], ['danger', 'medium'], ['hazard', 'medium'], ['risk', 'medium'],
    ['slippery', 'medium'], ['bite', 'medium'], ['flood', 'medium'], ['disease', 'medium'], ['unsafe', 'medium'],
    ['करंट', 'high'], ['शॉक', 'high'], ['अपघात', 'high'], ['जखमी', 'high'], ['कोसळ', 'high'], ['ठिणग्या', 'high'],
    ['आग लाग', 'medium'], ['आग लग', 'medium'], ['धोकादायक', 'medium'], ['धोका', 'medium'], ['पूर आला', 'medium'], ['रोगराई', 'medium'], ['आजार', 'medium'],
    ['झटका', 'high'], ['दुर्घटना', 'high'], ['एक्सीडेंट', 'high'], ['ऍक्सिडेंट', 'high'], ['अॅक्सिडेंट', 'high'], ['अपघात', 'high'], ['घायल', 'high'], ['स्पार्किंग', 'high'],
    ['खतरनाक', 'medium'], ['खतरा', 'medium'], ['बीमारी', 'medium'], ['बाढ़', 'medium'], ['फिसलन', 'medium'],
  ],
  severity: [
    ['burst', 1], ['huge', 1], ['massive', 1], ['large', 1], ['big', 1], ['overflowing', 1], ['flooded', 1],
    ['completely', 1], ['severe', 1], ['very bad', 1], ['flowing', 1], ['deep', 1], ['entire road', 1], ['stinking', 1], ['foul smell', 1],
    ['फुटली', 1], ['मोठ', 1], ['प्रचंड', 1], ['वाहत', 1], ['तुंबले', 1], ['पूर्णपणे', 1], ['दुर्गंधी', 1], ['खोल', 1],
    ['फट', 1], ['बड़ा', 1], ['बड़े', 1], ['भारी', 1], ['बह रहा', 1], ['पूरी तरह', 1], ['बदबू', 1], ['गहरा', 1],
  ],
  vulnerable: [
    ['school', 1], ['college', 1], ['hospital', 1], ['clinic', 1], ['children', 1], ['kids', 1], ['elderly', 1],
    ['senior citizen', 1], ['playground', 1], ['anganwadi', 1], ['bus stop', 1], ['railway station', 1], ['market', 1],
    ['शाळ', 1], ['महाविद्यालय', 1], ['कॉलेज', 1], ['रुग्णालय', 1], ['दवाखान', 1], ['हॉस्पिटल', 1], ['लहान मुल', 1],
    ['मुलं', 1], ['ज्येष्ठ नागरिक', 1], ['अंगणवाडी', 1], ['बस स्टॉप', 1], ['बस थांब', 1], ['मंडई', 1], ['बाजार', 1],
    ['स्कूल', 1], ['विद्यालय', 1], ['अस्पताल', 1], ['बच्चे', 1], ['बुजुर्ग', 1], ['बाज़ार', 1], ['खेल का मैदान', 1],
  ],
  wideArea: [
    ['entire area', 1], ['whole area', 1], ['whole street', 1], ['whole colony', 1], ['entire locality', 1],
    ['many houses', 1], ['all residents', 1], ['whole society', 1], ['everyone', 1], ['hundreds of', 1],
    ['संपूर्ण', 1], ['सगळ्या', 1], ['पूर्ण परिसर', 1], ['सर्व नागरिक', 1], ['संपूर्ण सोसायटी', 1], ['अख्ख', 1], ['सर्व घरां', 1],
    ['पूरे इलाके', 1], ['पूरी कॉलोनी', 1], ['सारे', 1], ['सभी लोग', 1], ['पूरे मोहल्ले', 1], ['सभी घर', 1],
  ],
};
