/**
 * DEMO DATA ONLY. Every record created from this file is stored with isDemo: true and is
 * labelled "Demo" in the UI. Coordinates are approximate locality centres with a small
 * offset; they are not real citizen locations.
 *
 * statusPath: statuses the complaint has moved through after "submitted".
 * citizen: index into DEMO_CITIZENS.
 */
export const DEMO_CITIZENS = [
  { name: 'Asha Patil', email: 'citizen@civicsense.dev', preferredLanguage: 'mr' },
  { name: 'Rahul Sharma', email: 'rahul@civicsense.dev', preferredLanguage: 'hi' },
  { name: 'Meera Iyer', email: 'meera@civicsense.dev', preferredLanguage: 'en' },
];

export const DEMO_COMPLAINTS = [
  // Duplicate pair / area cluster: garbage in Kasba Peth (Marathi + Hindi)
  {
    text: 'मंडईजवळ गेल्या तीन दिवसांपासून कचऱ्याचा मोठा ढीग पडून आहे, खूप दुर्गंधी येत आहे.',
    language: 'mr', locality: 'Kasba Peth', landmark: 'मंडई', daysAgo: 3, citizen: 0,
    statusPath: [], offset: [0.0008, -0.0004],
  },
  {
    text: 'मंडई के पास कूड़े का ढेर लगा है, दो दिन से कोई उठाने नहीं आया।',
    language: 'hi', locality: 'Kasba Peth', landmark: '', daysAgo: 1, citizen: 1,
    statusPath: [], offset: [0.0012, -0.0009],
  },
  // Critical safety hazard, open long enough to show smart escalation
  {
    text: 'Live electric wires are hanging near a school gate. Children pass here every morning.',
    language: 'en', locality: 'Hadapsar', landmark: 'Sadhana School', daysAgo: 3, citizen: 2,
    statusPath: ['assigned'], offset: [0.002, 0.0015],
  },
  // Work in progress
  {
    text: 'पाण्याची पाईपलाईन फुटली आहे आणि रस्त्यावर पाणी वाहत आहे.',
    language: 'mr', locality: 'Kothrud', landmark: 'Karishma Chowk', daysAgo: 2, citizen: 0,
    statusPath: ['assigned', 'in_progress'], offset: [0.0009, 0.0006],
  },
  // Resolved
  {
    text: 'सड़क पर बहुत बड़ा गड्ढा है, कल एक बाइक वाले का एक्सीडेंट हो गया।',
    language: 'hi', locality: 'Kondhwa', landmark: 'Kausar Baug junction', daysAgo: 6, citizen: 1,
    statusPath: ['assigned', 'in_progress', 'resolved'], offset: [0.0015, -0.002],
  },
];
