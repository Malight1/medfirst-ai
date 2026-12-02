// A starter list of major public hospitals, compiled from public knowledge, NOT a verified registry.
// Each state has at least one federal or state teaching hospital that runs an emergency unit.
//
// Fields: name, state (code), city, type, emergency (true when it has a 24-hour emergency unit as a matter
// of policy for its type), verifiedAt (ISO date when someone phoned and confirmed, otherwise null).
// Real opening hours, phone numbers and which tests are available (for example malaria) are NOT listed,
// because they could not be verified. To load verified records from the Nigeria Health Facility Registry
// or your own survey, use scripts/import-facilities.mjs.

const F = (name, state, city, type) => ({ name, state, city, type, emergency: true, verifiedAt: null });

export const FACILITIES = [
  F("Lagos University Teaching Hospital (LUTH)", "LA", "Idi-Araba, Surulere", "Teaching hospital"),
  F("Lagos State University Teaching Hospital (LASUTH)", "LA", "Ikeja", "Teaching hospital"),
  F("Federal Medical Centre, Ebute-Metta", "LA", "Ebute-Metta", "Federal medical centre"),
  F("University College Hospital (UCH)", "OY", "Ibadan", "Teaching hospital"),
  F("National Hospital Abuja", "FC", "Abuja", "Federal hospital"),
  F("University of Abuja Teaching Hospital", "FC", "Gwagwalada", "Teaching hospital"),
  F("Aminu Kano Teaching Hospital", "KN", "Kano", "Teaching hospital"),
  F("Murtala Muhammad Specialist Hospital", "KN", "Kano", "Specialist hospital"),
  F("University of Port Harcourt Teaching Hospital", "RI", "Port Harcourt", "Teaching hospital"),
  F("University of Nigeria Teaching Hospital (UNTH)", "EN", "Ituku-Ozalla", "Teaching hospital"),
  F("Ahmadu Bello University Teaching Hospital", "KD", "Shika, Zaria", "Teaching hospital"),
  F("Barau Dikko Teaching Hospital", "KD", "Kaduna", "Teaching hospital"),
  F("University of Maiduguri Teaching Hospital", "BO", "Maiduguri", "Teaching hospital"),
  F("University of Benin Teaching Hospital", "ED", "Benin City", "Teaching hospital"),
  F("Nnamdi Azikiwe University Teaching Hospital", "AN", "Nnewi", "Teaching hospital"),
  F("Jos University Teaching Hospital", "PL", "Jos", "Teaching hospital"),
  F("Obafemi Awolowo University Teaching Hospitals Complex", "OS", "Ile-Ife", "Teaching hospital"),
  F("University of Ilorin Teaching Hospital", "KW", "Ilorin", "Teaching hospital"),
  F("Usmanu Danfodiyo University Teaching Hospital", "SO", "Sokoto", "Teaching hospital"),
  F("Federal Medical Centre, Umuahia", "AB", "Umuahia", "Federal medical centre"),
  F("University of Calabar Teaching Hospital", "CR", "Calabar", "Teaching hospital"),
  F("University of Uyo Teaching Hospital", "AK", "Uyo", "Teaching hospital"),
  F("Federal Medical Centre, Owerri", "IM", "Owerri", "Federal medical centre"),
  F("Federal Medical Centre, Yenagoa", "BY", "Yenagoa", "Federal medical centre"),
  F("Federal Medical Centre, Abeokuta", "OG", "Abeokuta", "Federal medical centre"),
  F("Federal Teaching Hospital, Ido-Ekiti", "EK", "Ido-Ekiti", "Teaching hospital"),
  F("Federal Medical Centre, Owo", "ON", "Owo", "Federal medical centre"),
  F("Federal Medical Centre, Makurdi", "BE", "Makurdi", "Federal medical centre"),
  F("Federal Medical Centre, Lokoja", "KG", "Lokoja", "Federal medical centre"),
  F("Federal Medical Centre, Birnin Kebbi", "KB", "Birnin Kebbi", "Federal medical centre"),
  F("Federal Medical Centre, Katsina", "KT", "Katsina", "Federal medical centre"),
  F("Federal Medical Centre, Gusau", "ZA", "Gusau", "Federal medical centre"),
  F("Federal Medical Centre, Bida", "NI", "Bida", "Federal medical centre"),
  F("Federal Teaching Hospital, Gombe", "GM", "Gombe", "Teaching hospital"),
  F("Federal Medical Centre, Yola", "AD", "Yola", "Federal medical centre"),
  F("Federal Medical Centre, Jalingo", "TA", "Jalingo", "Federal medical centre"),
  F("Abubakar Tafawa Balewa University Teaching Hospital", "BA", "Bauchi", "Teaching hospital"),
  F("Federal Medical Centre, Nguru", "YO", "Nguru", "Federal medical centre"),
  F("Rasheed Shekoni Federal University Teaching Hospital", "JG", "Dutse", "Teaching hospital"),
  F("Dalhatu Araf Specialist Hospital", "NA", "Lafia", "Specialist hospital"),
  F("Alex Ekwueme Federal University Teaching Hospital", "EB", "Abakaliki", "Teaching hospital"),
  F("Delta State University Teaching Hospital", "DE", "Oghara", "Teaching hospital"),
];

export const MAPS_NEAR_ME = "https://www.google.com/maps/search/?api=1&query=hospital%20near%20me";
export const mapsLink = (f, stateName) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${f.name}, ${f.city}, ${stateName}, Nigeria`)}`;
