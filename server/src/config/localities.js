/**
 * Known wards/localities for the demo city (Pune). Used for:
 *  - locality suggestions in the complaint form
 *  - recognising a locality that the citizen *mentions* in the complaint text
 *    (only exact mentions are extracted; nothing is guessed)
 *  - approximate centres for seeded demo complaints (never for real citizen reports)
 */
export const LOCALITIES = Object.freeze([
  { name: 'Kothrud', aliases: ['कोथरूड', 'कोथरुड'], center: { lat: 18.5074, lng: 73.8077 } },
  { name: 'Shivajinagar', aliases: ['शिवाजीनगर', 'शिवाजी नगर', 'shivaji nagar'], center: { lat: 18.5308, lng: 73.8475 } },
  { name: 'Hadapsar', aliases: ['हडपसर'], center: { lat: 18.5089, lng: 73.926 } },
  { name: 'Aundh', aliases: ['औंध'], center: { lat: 18.558, lng: 73.8075 } },
  { name: 'Baner', aliases: ['बाणेर', 'बानेर'], center: { lat: 18.559, lng: 73.7868 } },
  { name: 'Kasba Peth', aliases: ['कसबा पेठ', 'कसबा'], center: { lat: 18.5196, lng: 73.8553 } },
  { name: 'Yerawada', aliases: ['येरवडा', 'yerwada'], center: { lat: 18.5529, lng: 73.8796 } },
  { name: 'Warje', aliases: ['वारजे'], center: { lat: 18.4847, lng: 73.801 } },
  { name: 'Kondhwa', aliases: ['कोंढवा'], center: { lat: 18.4675, lng: 73.889 } },
  { name: 'Viman Nagar', aliases: ['विमान नगर', 'विमाननगर', 'vimannagar'], center: { lat: 18.5679, lng: 73.9143 } },
  { name: 'Sinhagad Road', aliases: ['सिंहगड रोड', 'सिंहगड रस्ता', 'sinhgad road'], center: { lat: 18.4735, lng: 73.824 } },
  { name: 'Deccan Gymkhana', aliases: ['डेक्कन', 'deccan'], center: { lat: 18.5167, lng: 73.8411 } },
  { name: 'Karve Nagar', aliases: ['कर्वेनगर', 'कर्वे नगर', 'karvenagar'], center: { lat: 18.4904, lng: 73.8165 } },
  { name: 'Wakad', aliases: ['वाकड'], center: { lat: 18.5987, lng: 73.7653 } },
]);

export const MAP_DEFAULT_CENTER = Object.freeze({ lat: 18.5204, lng: 73.8567, zoom: 12 });
