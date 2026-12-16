/**
 * States / Union Territories of India with their major cities and towns.
 *
 * Used by the location pickers so a city can only be chosen from the state the
 * user picked (e.g. Telangana + Bengaluru is impossible). The lists include the
 * districts and larger towns of every state; people from smaller towns can pick
 * "Other city / town" and type their own name inside the chosen state.
 */
export interface StateWithCities {
  state: string;
  cities: string[];
}

export const INDIA_STATES: StateWithCities[] = [
  {
    state: 'Andhra Pradesh',
    cities: [
      'Amaravati', 'Anantapur', 'Bhimavaram', 'Chittoor', 'Eluru', 'Guntur', 'Hindupur',
      'Kadapa', 'Kakinada', 'Kurnool', 'Machilipatnam', 'Madanapalle', 'Nandyal', 'Nellore',
      'Ongole', 'Proddatur', 'Rajahmundry', 'Srikakulam', 'Tenali', 'Tirupati', 'Vijayawada',
      'Visakhapatnam', 'Vizianagaram',
    ],
  },
  {
    state: 'Arunachal Pradesh',
    cities: ['Aalo', 'Bomdila', 'Itanagar', 'Khonsa', 'Naharlagun', 'Pasighat', 'Roing', 'Tawang', 'Tezu', 'Ziro'],
  },
  {
    state: 'Assam',
    cities: [
      'Barpeta', 'Bongaigaon', 'Dhubri', 'Dibrugarh', 'Diphu', 'Goalpara', 'Guwahati', 'Haflong',
      'Jorhat', 'Karimganj', 'Nagaon', 'North Lakhimpur', 'Silchar', 'Sivasagar', 'Tezpur', 'Tinsukia',
    ],
  },
  {
    state: 'Bihar',
    cities: [
      'Arrah', 'Begusarai', 'Bhagalpur', 'Bihar Sharif', 'Chapra', 'Darbhanga', 'Gaya', 'Hajipur',
      'Jamui', 'Katihar', 'Madhubani', 'Motihari', 'Munger', 'Muzaffarpur', 'Nawada', 'Patna',
      'Purnia', 'Samastipur', 'Sasaram', 'Siwan',
    ],
  },
  {
    state: 'Chhattisgarh',
    cities: ['Ambikapur', 'Bhilai', 'Bilaspur', 'Champa', 'Dhamtari', 'Durg', 'Jagdalpur', 'Janjgir', 'Korba', 'Raigarh', 'Raipur', 'Rajnandgaon'],
  },
  {
    state: 'Goa',
    cities: ['Bicholim', 'Canacona', 'Curchorem', 'Mapusa', 'Margao', 'Panaji', 'Ponda', 'Vasco da Gama'],
  },
  {
    state: 'Gujarat',
    cities: [
      'Ahmedabad', 'Anand', 'Bharuch', 'Bhavnagar', 'Bhuj', 'Dwarka', 'Gandhinagar', 'Godhra',
      'Gondal', 'Jamnagar', 'Junagadh', 'Mehsana', 'Morbi', 'Nadiad', 'Navsari', 'Palanpur',
      'Patan', 'Porbandar', 'Rajkot', 'Surat', 'Vadodara', 'Valsad', 'Vapi', 'Veraval',
    ],
  },
  {
    state: 'Haryana',
    cities: [
      'Ambala', 'Bahadurgarh', 'Bhiwani', 'Faridabad', 'Fatehabad', 'Gurugram', 'Hisar', 'Jind',
      'Kaithal', 'Karnal', 'Kurukshetra', 'Narnaul', 'Palwal', 'Panchkula', 'Panipat', 'Rewari',
      'Rohtak', 'Sirsa', 'Sonipat', 'Yamunanagar',
    ],
  },
  {
    state: 'Himachal Pradesh',
    cities: ['Baddi', 'Bilaspur', 'Chamba', 'Dharamshala', 'Hamirpur', 'Kullu', 'Manali', 'Mandi', 'Nahan', 'Palampur', 'Shimla', 'Solan', 'Sundernagar', 'Una'],
  },
  {
    state: 'Jharkhand',
    cities: ['Bokaro Steel City', 'Chaibasa', 'Chirkunda', 'Deoghar', 'Dhanbad', 'Dumka', 'Giridih', 'Hazaribagh', 'Jamshedpur', 'Medininagar', 'Phusro', 'Ramgarh', 'Ranchi', 'Sahibganj'],
  },
  {
    state: 'Karnataka',
    cities: [
      'Bagalkot', 'Ballari', 'Belagavi', 'Bengaluru', 'Bidar', 'Chikkamagaluru', 'Chitradurga',
      'Davanagere', 'Dharwad', 'Gadag', 'Hassan', 'Hospet', 'Hubballi', 'Kolar', 'Mandya',
      'Mangaluru', 'Mysuru', 'Puttur', 'Raichur', 'Shivamogga', 'Sirsi', 'Tumakuru', 'Udupi', 'Vijayapura',
    ],
  },
  {
    state: 'Kerala',
    cities: [
      'Alappuzha', 'Ernakulam', 'Idukki', 'Kalpetta', 'Kannur', 'Kasaragod', 'Kayamkulam',
      'Kochi', 'Kollam', 'Kottayam', 'Kozhikode', 'Malappuram', 'Muvattupuzha', 'Palakkad',
      'Pathanamthitta', 'Perinthalmanna', 'Thiruvananthapuram', 'Thrissur',
    ],
  },
  {
    state: 'Madhya Pradesh',
    cities: [
      'Bhind', 'Bhopal', 'Burhanpur', 'Chhindwara', 'Damoh', 'Dewas', 'Gwalior', 'Indore',
      'Jabalpur', 'Khandwa', 'Mandsaur', 'Murwara (Katni)', 'Rewa', 'Sagar', 'Satna',
      'Shivpuri', 'Singrauli', 'Ujjain', 'Vidisha',
    ],
  },
  {
    state: 'Maharashtra',
    cities: [
      'Ahmednagar', 'Akola', 'Amravati', 'Aurangabad (Chhatrapati Sambhajinagar)', 'Bhiwandi',
      'Chandrapur', 'Dhule', 'Ichalkaranji', 'Jalgaon', 'Kolhapur', 'Latur', 'Mumbai', 'Nagpur',
      'Nanded', 'Nashik', 'Navi Mumbai', 'Panvel', 'Parbhani', 'Pune', 'Ratnagiri', 'Sangli',
      'Satara', 'Solapur', 'Thane', 'Vasai-Virar',
    ],
  },
  {
    state: 'Manipur',
    cities: ['Bishnupur', 'Chandel', 'Churachandpur', 'Imphal', 'Kakching', 'Senapati', 'Thoubal', 'Ukhrul'],
  },
  {
    state: 'Meghalaya',
    cities: ['Baghmara', 'Jowai', 'Nongpoh', 'Nongstoin', 'Shillong', 'Tura', 'Williamnagar'],
  },
  {
    state: 'Mizoram',
    cities: ['Aizawl', 'Champhai', 'Kolasib', 'Lawngtlai', 'Lunglei', 'Saiha', 'Serchhip'],
  },
  {
    state: 'Nagaland',
    cities: ['Dimapur', 'Kohima', 'Mokokchung', 'Mon', 'Tuensang', 'Wokha', 'Zunheboto'],
  },
  {
    state: 'Odisha',
    cities: ['Angul', 'Balangir', 'Balasore', 'Berhampur', 'Bhadrak', 'Bhubaneswar', 'Cuttack', 'Dhenkanal', 'Jharsuguda', 'Koraput', 'Puri', 'Rayagada', 'Rourkela', 'Sambalpur'],
  },
  {
    state: 'Punjab',
    cities: [
      'Abohar', 'Amritsar', 'Batala', 'Bathinda', 'Firozpur', 'Hoshiarpur', 'Jalandhar', 'Khanna',
      'Ludhiana', 'Malerkotla', 'Moga', 'Mohali', 'Pathankot', 'Patiala', 'Phagwara', 'Sangrur',
    ],
  },
  {
    state: 'Rajasthan',
    cities: [
      'Ajmer', 'Alwar', 'Baran', 'Beawar', 'Bharatpur', 'Bhilwara', 'Bikaner', 'Chittorgarh',
      'Churu', 'Hanumangarh', 'Jaipur', 'Jhunjhunu', 'Jodhpur', 'Kishangarh', 'Kota', 'Pali',
      'Sikar', 'Sri Ganganagar', 'Tonk', 'Udaipur',
    ],
  },
  {
    state: 'Sikkim',
    cities: ['Gangtok', 'Gyalshing', 'Mangan', 'Namchi', 'Rangpo', 'Singtam'],
  },
  {
    state: 'Tamil Nadu',
    cities: [
      'Chennai', 'Coimbatore', 'Cuddalore', 'Dindigul', 'Erode', 'Hosur', 'Kanchipuram', 'Karur',
      'Kumbakonam', 'Madurai', 'Nagercoil', 'Ooty (Udhagamandalam)', 'Pudukkottai', 'Salem',
      'Sivakasi', 'Thanjavur', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tiruppur',
      'Vellore', 'Villupuram',
    ],
  },
  {
    state: 'Telangana',
    cities: [
      'Adilabad', 'Hyderabad', 'Jagtial', 'Karimnagar', 'Khammam', 'Mahabubnagar', 'Mancherial',
      'Miryalaguda', 'Nalgonda', 'Nizamabad', 'Ramagundam', 'Secunderabad', 'Siddipet', 'Suryapet',
      'Warangal',
    ],
  },
  {
    state: 'Tripura',
    cities: ['Agartala', 'Ambassa', 'Belonia', 'Dharmanagar', 'Kailashahar', 'Khowai', 'Udaipur'],
  },
  {
    state: 'Uttar Pradesh',
    cities: [
      'Agra', 'Aligarh', 'Ayodhya', 'Bareilly', 'Budaun', 'Etawah', 'Farrukhabad', 'Firozabad',
      'Ghaziabad', 'Gorakhpur', 'Greater Noida', 'Jhansi', 'Kanpur', 'Lucknow', 'Mathura', 'Meerut',
      'Moradabad', 'Muzaffarnagar', 'Noida', 'Prayagraj', 'Rampur', 'Saharanpur', 'Shahjahanpur',
      'Sultanpur', 'Varanasi',
    ],
  },
  {
    state: 'Uttarakhand',
    cities: ['Almora', 'Dehradun', 'Haldwani', 'Haridwar', 'Kashipur', 'Mussoorie', 'Nainital', 'Pithoragarh', 'Ramnagar', 'Rishikesh', 'Roorkee', 'Rudrapur'],
  },
  {
    state: 'West Bengal',
    cities: [
      'Asansol', 'Balurghat', 'Bankura', 'Barasat', 'Bardhaman', 'Berhampore', 'Cooch Behar',
      'Darjeeling', 'Durgapur', 'Haldia', 'Howrah', 'Jalpaiguri', 'Kalyani', 'Kharagpur',
      'Kolkata', 'Krishnanagar', 'Malda', 'Midnapore', 'Purulia', 'Siliguri',
    ],
  },
  {
    state: 'Andaman and Nicobar Islands',
    cities: ['Car Nicobar', 'Diglipur', 'Havelock Island', 'Port Blair', 'Rangat'],
  },
  { state: 'Chandigarh', cities: ['Chandigarh'] },
  {
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    cities: ['Amli', 'Daman', 'Diu', 'Silvassa'],
  },
  {
    state: 'Delhi',
    cities: ['Central Delhi', 'Dwarka', 'East Delhi', 'Karol Bagh', 'New Delhi', 'North Delhi', 'Rohini', 'Saket', 'Shahdara', 'South Delhi', 'West Delhi'],
  },
  {
    state: 'Jammu and Kashmir',
    cities: ['Anantnag', 'Baramulla', 'Doda', 'Jammu', 'Kathua', 'Kulgam', 'Pulwama', 'Rajouri', 'Sopore', 'Srinagar', 'Udhampur'],
  },
  { state: 'Ladakh', cities: ['Kargil', 'Leh'] },
  { state: 'Lakshadweep', cities: ['Agatti', 'Amini', 'Kavaratti', 'Minicoy'] },
  { state: 'Puducherry', cities: ['Karaikal', 'Mahe', 'Puducherry', 'Yanam'] },
];

/** Old / alternate spellings mapped to the canonical city name used above. */
const CITY_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  baroda: 'Vadodara',
  belgaum: 'Belagavi',
  bombay: 'Mumbai',
  calcutta: 'Kolkata',
  cochin: 'Kochi',
  gurgaon: 'Gurugram',
  hubli: 'Hubballi',
  madras: 'Chennai',
  mangalore: 'Mangaluru',
  mysore: 'Mysuru',
  pondicherry: 'Puducherry',
  trivandrum: 'Thiruvananthapuram',
  vizag: 'Visakhapatnam',
  allahabad: 'Prayagraj',
};

const STATE_ALIASES: Record<string, string> = {
  orissa: 'Odisha',
  pondicherry: 'Puducherry',
  uttaranchal: 'Uttarakhand',
  'jammu & kashmir': 'Jammu and Kashmir',
  'j&k': 'Jammu and Kashmir',
  'nct of delhi': 'Delhi',
  'delhi (nct)': 'Delhi',
  'new delhi': 'Delhi',
  delhi: 'Delhi',
};

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Returns the canonical state / UT name for any spelling, or null. */
export function findState(name: string | null | undefined): string | null {
  const key = normalizeKey(String(name || ''));
  if (!key) return null;
  const alias = STATE_ALIASES[key];
  const match = INDIA_STATES.find((entry) => normalizeKey(entry.state) === (alias ? normalizeKey(alias) : key));
  return match?.state ?? null;
}

/** Cities that belong to a state (empty when the state is unknown). */
export function citiesForState(stateName: string | null | undefined): string[] {
  const canonicalState = findState(stateName);
  if (!canonicalState) return [];
  return INDIA_STATES.find((entry) => entry.state === canonicalState)?.cities ?? [];
}

/** The canonical city name when the city really belongs to that state, otherwise null. */
export function canonicalCity(stateName: string | null | undefined, cityName: string | null | undefined): string | null {
  const cities = citiesForState(stateName);
  const key = normalizeKey(String(cityName || ''));
  if (!cities.length || !key) return null;
  const alias = CITY_ALIASES[key];
  if (alias && cities.includes(alias)) return alias;
  return cities.find((city) => normalizeKey(city) === key) ?? null;
}

/** True only when the city is one of the listed cities of that exact state. */
export function cityBelongsToState(stateName: string | null | undefined, cityName: string | null | undefined): boolean {
  return Boolean(canonicalCity(stateName, cityName));
}

/** The state that actually contains this city, or null for towns outside the list. */
export function stateOfCity(cityName: string | null | undefined): string | null {
  const key = normalizeKey(String(cityName || ''));
  if (!key) return null;
  const alias = CITY_ALIASES[key];
  const target = normalizeKey(alias || key);
  for (const entry of INDIA_STATES) {
    if (entry.cities.some((city) => normalizeKey(city) === target)) return entry.state;
  }
  return null;
}

/**
 * Validation for a state + city pair.
 * Returns null when the pair is valid, otherwise a message for the user.
 * A town that is not in any list is allowed as long as it does not belong to a
 * different state (e.g. Bengaluru cannot be saved under Telangana).
 */
export function validateLocation(
  stateName: string | null | undefined,
  cityName: string | null | undefined
): string | null {
  const canonicalState = findState(stateName);
  if (!canonicalState) return 'Choose your state / UT.';
  const city = String(cityName || '').trim();
  if (!city) return 'Choose your city / town.';
  if (canonicalCity(canonicalState, city)) return null;
  const actualState = stateOfCity(city);
  if (actualState && actualState !== canonicalState) {
    return `${city} is in ${actualState}, not ${canonicalState}. Pick a city inside ${canonicalState}.`;
  }
  return null;
}
