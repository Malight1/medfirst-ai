// Nigeria's 36 states and the FCT. The map shapes are in src/data/nigeria-map.js.
// pop = population in millions (rounded). adopt = how likely people in that state are to use a phone triage tool.
// region drives which language people there tend to type in.

const S = (code, name, pop, adopt, region, lgas) => ({ code, name, pop, adopt, region, lgas });

export const STATES = [
  S("SO", "Sokoto", 5.8, 0.5, "nw", ["Sokoto North", "Sokoto South", "Wamako"]),
  S("KT", "Katsina", 9.3, 0.5, "nw", ["Katsina", "Daura", "Funtua"]),
  S("JG", "Jigawa", 7.0, 0.5, "nw", ["Dutse", "Hadejia", "Gumel"]),
  S("YO", "Yobe", 3.3, 0.4, "ne", ["Damaturu", "Potiskum", "Gashua"]),
  S("KB", "Kebbi", 5.0, 0.5, "nw", ["Birnin Kebbi", "Argungu", "Zuru"]),
  S("ZA", "Zamfara", 5.0, 0.5, "nw", ["Gusau", "Kaura Namoda", "Talata Mafara"]),
  S("KN", "Kano", 15.4, 0.9, "nw", ["Kano Municipal", "Nasarawa", "Fagge", "Gwale", "Tarauni", "Ungogo"]),
  S("BA", "Bauchi", 8.0, 0.5, "ne", ["Bauchi", "Azare", "Misau"]),
  S("BO", "Borno", 6.5, 0.4, "ne", ["Maiduguri", "Jere", "Konduga"]),
  S("NI", "Niger", 6.0, 0.7, "nc", ["Minna", "Suleja", "Bida"]),
  S("KD", "Kaduna", 9.0, 1.0, "nw", ["Kaduna North", "Kaduna South", "Zaria", "Chikun"]),
  S("PL", "Plateau", 4.7, 0.8, "nc", ["Jos North", "Jos South", "Bokkos"]),
  S("GM", "Gombe", 3.5, 0.5, "ne", ["Gombe", "Kaltungo", "Billiri"]),
  S("AD", "Adamawa", 4.5, 0.5, "ne", ["Yola North", "Yola South", "Mubi"]),
  S("KW", "Kwara", 3.6, 0.9, "nc", ["Ilorin West", "Ilorin East", "Offa"]),
  S("EK", "Ekiti", 3.6, 0.9, "sw", ["Ado Ekiti", "Ikere", "Ijero"]),
  S("FC", "FCT Abuja", 3.8, 2.0, "nc", ["Abuja Municipal", "Gwagwalada", "Bwari", "Kuje"]),
  S("NA", "Nasarawa", 2.7, 0.8, "nc", ["Lafia", "Keffi", "Karu"]),
  S("TA", "Taraba", 3.5, 0.5, "ne", ["Jalingo", "Wukari", "Bali"]),
  S("OY", "Oyo", 8.0, 1.8, "sw", ["Ibadan North", "Ibadan North-West", "Ibadan South-West", "Ogbomosho North", "Oyo East"]),
  S("OS", "Osun", 4.7, 1.0, "sw", ["Osogbo", "Ife Central", "Ilesa East"]),
  S("KG", "Kogi", 4.8, 0.7, "nc", ["Lokoja", "Okene", "Kabba"]),
  S("EN", "Enugu", 5.0, 1.3, "se", ["Enugu North", "Enugu South", "Nsukka"]),
  S("BE", "Benue", 6.0, 0.7, "nc", ["Makurdi", "Gboko", "Otukpo"]),
  S("EB", "Ebonyi", 3.1, 0.7, "se", ["Abakaliki", "Afikpo North", "Ezza North"]),
  S("CR", "Cross River", 4.4, 0.9, "ss", ["Calabar Municipal", "Ogoja", "Ikom"]),
  S("OG", "Ogun", 6.0, 1.5, "sw", ["Abeokuta South", "Ijebu Ode", "Sagamu", "Ifo"]),
  S("ON", "Ondo", 5.1, 1.0, "sw", ["Akure South", "Ondo West", "Owo"]),
  S("ED", "Edo", 5.0, 1.2, "ss", ["Oredo", "Egor", "Ikpoba Okha"]),
  S("AN", "Anambra", 6.0, 1.4, "se", ["Awka South", "Onitsha North", "Nnewi North"]),
  S("AB", "Abia", 3.9, 1.1, "se", ["Aba South", "Umuahia North", "Aba North"]),
  S("AK", "Akwa Ibom", 6.0, 1.0, "ss", ["Uyo", "Eket", "Ikot Ekpene"]),
  S("LA", "Lagos", 15.0, 2.6, "sw", ["Alimosho", "Ikeja", "Epe", "Eti-Osa", "Ibeju-Lekki", "Surulere", "Kosofe", "Mushin", "Oshodi-Isolo", "Agege", "Ikorodu", "Badagry", "Lagos Mainland", "Apapa"]),
  S("DE", "Delta", 6.0, 1.1, "ss", ["Warri South", "Oshimili South", "Uvwie"]),
  S("IM", "Imo", 5.5, 1.1, "se", ["Owerri Municipal", "Owerri North", "Orlu"]),
  S("RI", "Rivers", 7.5, 1.7, "ss", ["Port Harcourt", "Obio/Akpor", "Eleme", "Bonny"]),
  S("BY", "Bayelsa", 2.5, 0.8, "ss", ["Yenagoa", "Southern Ijaw", "Ogbia"]),
];

export const STATE_BY_CODE = Object.fromEntries(STATES.map((s) => [s.code, s]));
export const STATE_BY_NAME = Object.fromEntries(STATES.map((s) => [s.name, s]));

export const REGION_LANG = {
  sw: { English: 40, Pidgin: 20, Yoruba: 38, Hausa: 1, Igbo: 1 },
  nw: { English: 38, Pidgin: 6, Yoruba: 1, Hausa: 54, Igbo: 1 },
  ne: { English: 40, Pidgin: 8, Yoruba: 1, Hausa: 50, Igbo: 1 },
  nc: { English: 50, Pidgin: 30, Yoruba: 6, Hausa: 12, Igbo: 2 },
  se: { English: 42, Pidgin: 22, Yoruba: 1, Hausa: 1, Igbo: 34 },
  ss: { English: 48, Pidgin: 46, Yoruba: 1, Hausa: 1, Igbo: 4 },
};
