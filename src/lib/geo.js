// Nigeria's 36 states and the FCT as a tile map (x = column, y = row), arranged to follow real geography.
// pop = population in millions (rounded). adopt = how likely people in that state are to use a phone triage tool.
// region drives which language people there tend to type in.

const S = (code, name, x, y, pop, adopt, region, lgas) => ({ code, name, x, y, pop, adopt, region, lgas });

export const STATES = [
  S("SO", "Sokoto", 1, 0, 5.8, 0.5, "nw", ["Sokoto North", "Sokoto South", "Wamako"]),
  S("KT", "Katsina", 3, 0, 9.3, 0.5, "nw", ["Katsina", "Daura", "Funtua"]),
  S("JG", "Jigawa", 5, 0, 7.0, 0.5, "nw", ["Dutse", "Hadejia", "Gumel"]),
  S("YO", "Yobe", 7, 0, 3.3, 0.4, "ne", ["Damaturu", "Potiskum", "Gashua"]),
  S("KB", "Kebbi", 0, 1, 5.0, 0.5, "nw", ["Birnin Kebbi", "Argungu", "Zuru"]),
  S("ZA", "Zamfara", 2, 1, 5.0, 0.5, "nw", ["Gusau", "Kaura Namoda", "Talata Mafara"]),
  S("KN", "Kano", 4, 1, 15.4, 0.9, "nw", ["Kano Municipal", "Nasarawa", "Fagge", "Gwale", "Tarauni", "Ungogo"]),
  S("BA", "Bauchi", 6, 1, 8.0, 0.5, "ne", ["Bauchi", "Azare", "Misau"]),
  S("BO", "Borno", 8, 1, 6.5, 0.4, "ne", ["Maiduguri", "Jere", "Konduga"]),
  S("NI", "Niger", 1, 2, 6.0, 0.7, "nc", ["Minna", "Suleja", "Bida"]),
  S("KD", "Kaduna", 3, 2, 9.0, 1.0, "nw", ["Kaduna North", "Kaduna South", "Zaria", "Chikun"]),
  S("PL", "Plateau", 5, 2, 4.7, 0.8, "nc", ["Jos North", "Jos South", "Bokkos"]),
  S("GM", "Gombe", 7, 2, 3.5, 0.5, "ne", ["Gombe", "Kaltungo", "Billiri"]),
  S("AD", "Adamawa", 8, 2, 4.5, 0.5, "ne", ["Yola North", "Yola South", "Mubi"]),
  S("KW", "Kwara", 0, 3, 3.6, 0.9, "nc", ["Ilorin West", "Ilorin East", "Offa"]),
  S("EK", "Ekiti", 1, 3, 3.6, 0.9, "sw", ["Ado Ekiti", "Ikere", "Ijero"]),
  S("FC", "FCT Abuja", 2, 3, 3.8, 2.0, "nc", ["Abuja Municipal", "Gwagwalada", "Bwari", "Kuje"]),
  S("NA", "Nasarawa", 4, 3, 2.7, 0.8, "nc", ["Lafia", "Keffi", "Karu"]),
  S("TA", "Taraba", 7, 3, 3.5, 0.5, "ne", ["Jalingo", "Wukari", "Bali"]),
  S("OY", "Oyo", 0, 4, 8.0, 1.8, "sw", ["Ibadan North", "Ibadan North-West", "Ibadan South-West", "Ogbomosho North", "Oyo East"]),
  S("OS", "Osun", 1, 4, 4.7, 1.0, "sw", ["Osogbo", "Ife Central", "Ilesa East"]),
  S("KG", "Kogi", 2, 4, 4.8, 0.7, "nc", ["Lokoja", "Okene", "Kabba"]),
  S("EN", "Enugu", 3, 4, 5.0, 1.3, "se", ["Enugu North", "Enugu South", "Nsukka"]),
  S("BE", "Benue", 4, 4, 6.0, 0.7, "nc", ["Makurdi", "Gboko", "Otukpo"]),
  S("EB", "Ebonyi", 5, 4, 3.1, 0.7, "se", ["Abakaliki", "Afikpo North", "Ezza North"]),
  S("CR", "Cross River", 6, 4, 4.4, 0.9, "ss", ["Calabar Municipal", "Ogoja", "Ikom"]),
  S("OG", "Ogun", 0, 5, 6.0, 1.5, "sw", ["Abeokuta South", "Ijebu Ode", "Sagamu", "Ifo"]),
  S("ON", "Ondo", 1, 5, 5.1, 1.0, "sw", ["Akure South", "Ondo West", "Owo"]),
  S("ED", "Edo", 2, 5, 5.0, 1.2, "ss", ["Oredo", "Egor", "Ikpoba Okha"]),
  S("AN", "Anambra", 3, 5, 6.0, 1.4, "se", ["Awka South", "Onitsha North", "Nnewi North"]),
  S("AB", "Abia", 4, 5, 3.9, 1.1, "se", ["Aba South", "Umuahia North", "Aba North"]),
  S("AK", "Akwa Ibom", 5, 5, 6.0, 1.0, "ss", ["Uyo", "Eket", "Ikot Ekpene"]),
  S("LA", "Lagos", 0, 6, 15.0, 2.6, "sw", ["Alimosho", "Ikeja", "Epe", "Eti-Osa", "Ibeju-Lekki", "Surulere", "Kosofe", "Mushin", "Oshodi-Isolo", "Agege", "Ikorodu", "Badagry", "Lagos Mainland", "Apapa"]),
  S("DE", "Delta", 2, 6, 6.0, 1.1, "ss", ["Warri South", "Oshimili South", "Uvwie"]),
  S("IM", "Imo", 3, 6, 5.5, 1.1, "se", ["Owerri Municipal", "Owerri North", "Orlu"]),
  S("RI", "Rivers", 4, 6, 7.5, 1.7, "ss", ["Port Harcourt", "Obio/Akpor", "Eleme", "Bonny"]),
  S("BY", "Bayelsa", 3, 7, 2.5, 0.8, "ss", ["Yenagoa", "Southern Ijaw", "Ogbia"]),
];

export const STATE_BY_CODE = Object.fromEntries(STATES.map((s) => [s.code, s]));
export const STATE_BY_NAME = Object.fromEntries(STATES.map((s) => [s.name, s]));
export const GRID = { cols: 9, rows: 8 };

export const REGION_LANG = {
  sw: { English: 40, Pidgin: 20, Yoruba: 38, Hausa: 1, Igbo: 1 },
  nw: { English: 38, Pidgin: 6, Yoruba: 1, Hausa: 54, Igbo: 1 },
  ne: { English: 40, Pidgin: 8, Yoruba: 1, Hausa: 50, Igbo: 1 },
  nc: { English: 50, Pidgin: 30, Yoruba: 6, Hausa: 12, Igbo: 2 },
  se: { English: 42, Pidgin: 22, Yoruba: 1, Hausa: 1, Igbo: 34 },
  ss: { English: 48, Pidgin: 46, Yoruba: 1, Hausa: 1, Igbo: 4 },
};
