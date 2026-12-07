'use strict';

/* Annonces Ghana — static frontend.
   Demo listings have no phone number and no real seller.
   Seller-created listings live in localStorage only, in this browser.
   No checkout here is live: sponsoring checkout is a demo state only. */

/* ------------------------------------------------------------------ */
/* Geography: Region > City > Neighbourhood (real place names only)   */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Geography: Region > City > Neighbourhood (real place names only)   */
/* An empty neighbourhood list means "city only, no neighbourhood    */
/* level recorded" for that city. Never invent a neighbourhood name.  */
/* ------------------------------------------------------------------ */
var GEO = {
  'Greater Accra': {
    'Accra': ['Osu', 'East Legon', 'Madina', 'Adenta', 'Cantonments', 'Labone', 'Dansoman', 'Achimota', 'Spintex', 'Lapaz'],
    'Tema': ['Tema Community 1', 'Tema Community 25', 'Sakumono', 'Ashaiman']
  },
  'Ashanti': {
    'Kumasi': ['Asokwa', 'Adum', 'Bantama', 'Ahodwo', 'Santasi', 'Tafo', 'Manhyia', 'Kwadaso'],
    'Obuasi': ['Obuasi Central', 'Tutuka']
  },
  'Western': {
    'Takoradi': ['Market Circle', 'Anaji', 'Effia'],
    'Sekondi': ['Sekondi Central', 'Ketan']
  },
  'Central': {
    'Cape Coast': [],
    'Kasoa': []
  },
  'Eastern': {
    'Koforidua': [],
    'Nkawkaw': []
  },
  'Northern': {
    'Tamale': [],
    'Yendi': []
  },
  'Volta': {
    'Ho': [],
    'Hohoe': []
  },
  'Bono': {
    'Sunyani': [],
    'Berekum': []
  },
  'Bono East': { 'Techiman': [] },
  'Ahafo': { 'Goaso': [] },
  'Savannah': { 'Damongo': [] },
  'North East': { 'Nalerigu': [] },
  'Upper East': { 'Bolgatanga': [] },
  'Upper West': { 'Wa': [] },
  'Oti': { 'Dambai': [] },
  'Western North': { 'Sefwi Wiawso': [] }
};

/* Regional capitals, used as the fallback centroid for a region. */
var REGION_CAPITALS = {
  'Greater Accra': 'Accra', 'Ashanti': 'Kumasi', 'Western': 'Takoradi',
  'Central': 'Cape Coast', 'Eastern': 'Koforidua', 'Northern': 'Tamale',
  'Volta': 'Ho', 'Bono': 'Sunyani', 'Bono East': 'Techiman',
  'Ahafo': 'Goaso', 'Savannah': 'Damongo', 'North East': 'Nalerigu',
  'Upper East': 'Bolgatanga', 'Upper West': 'Wa', 'Oti': 'Dambai',
  'Western North': 'Sefwi Wiawso'
};

/* APPROXIMATE centroids (latitude, longitude) for neighbourhood /
   city centres only. Never a seller's precise address. A listing's
   centroid is its neighbourhood centre when known, otherwise its
   city centre, otherwise its regional capital centre. */
var CENTROIDS = {
  'Accra': [5.604, -0.187], 'Osu': [5.555, -0.178], 'East Legon': [5.635, -0.153],
  'Madina': [5.683, -0.166], 'Adenta': [5.704, -0.164], 'Cantonments': [5.585, -0.176],
  'Labone': [5.571, -0.171], 'Dansoman': [5.540, -0.240], 'Achimota': [5.615, -0.227],
  'Spintex': [5.627, -0.090], 'Lapaz': [5.598, -0.233], 'Tema': [5.669, -0.016],
  'Sakumono': [5.625, -0.030], 'Ashaiman': [5.691, -0.035],
  'Kumasi': [6.688, -1.624], 'Asokwa': [6.670, -1.610], 'Adum': [6.690, -1.620],
  'Bantama': [6.700, -1.630], 'Ahodwo': [6.660, -1.600], 'Santasi': [6.660, -1.650],
  'Tafo': [6.710, -1.610], 'Manhyia': [6.700, -1.610], 'Kwadaso': [6.690, -1.660],
  'Obuasi': [6.200, -1.680], 'Takoradi': [4.900, -1.760], 'Sekondi': [4.940, -1.710],
  'Cape Coast': [5.100, -1.250], 'Kasoa': [5.530, -0.420], 'Koforidua': [6.090, -0.260],
  'Tamale': [9.400, -0.840], 'Ho': [6.600, 0.470], 'Sunyani': [7.340, -2.330],
  'Techiman': [7.590, -1.940], 'Goaso': [6.800, -2.520], 'Damongo': [9.080, -1.820],
  'Nalerigu': [10.350, -0.370], 'Bolgatanga': [10.790, -0.850], 'Wa': [10.060, -2.510],
  'Dambai': [8.070, 0.180], 'Sefwi Wiawso': [6.210, -2.490]
};

/* ------------------------------------------------------------------ */
/* Taxonomy: category > subcategories + dynamic attributes.          */
/* An attribute is {key, label, type: 'select'|'number'|'text',      */
/* options?}. Number attributes are filtered as a min/max range.     */
/* ------------------------------------------------------------------ */
function attr(key, label, type, options) {
  var a = { key: key, label: label, type: type };
  if (options) { a.options = options; }
  return a;
}

var TAXONOMY = {
  'Vehicles': {
    subcategories: ['Cars', 'Motorcycles & Scooters', 'Trucks & Commercial Vehicles', 'Buses & Microbuses', 'Vehicle Parts & Accessories', 'Boats & Watercraft'],
    attributes: [
      attr('brand', 'Make / Brand', 'select', ['Toyota', 'Honda', 'Hyundai', 'Kia', 'Nissan', 'Mercedes-Benz', 'BMW', 'Ford', 'Suzuki', 'Yamaha', 'Other']),
      attr('model', 'Model', 'text'),
      attr('year', 'Year', 'number'),
      attr('mileage', 'Mileage (km)', 'number'),
      attr('fuel', 'Fuel', 'select', ['Petrol', 'Diesel', 'Hybrid', 'Electric']),
      attr('transmission', 'Transmission', 'select', ['Automatic', 'Manual', 'CVT']),
      attr('body', 'Body type', 'select', ['Sedan', 'SUV', 'Hatchback', 'Pickup', 'Van', 'Other']),
      attr('registered', 'Registered', 'select', ['Yes', 'No'])
    ]
  },
  'Property': {
    subcategories: ['Houses', 'Apartments & Flats', 'Land', 'Commercial Property', 'Rooms & Shared', 'Shops & Offices'],
    attributes: [
      attr('propertyType', 'Property type', 'text'),
      attr('bedrooms', 'Bedrooms', 'select', ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '10+']),
      attr('bathrooms', 'Bathrooms', 'select', ['0', '1', '2', '3', '4', '5', '6', '6+']),
      attr('furnished', 'Furnished', 'select', ['Furnished', 'Unfurnished', 'Partly furnished'])
    ]
  },
  'Phones & Tablets': {
    subcategories: ['Mobile Phones', 'Tablets', 'Phone Accessories', 'Smart Watches'],
    attributes: [
      attr('brand', 'Brand', 'select', ['Samsung', 'Apple', 'Tecno', 'Infinix', 'Itel', 'Xiaomi', 'Huawei', 'Nokia', 'Google', 'Other']),
      attr('model', 'Model', 'text'),
      attr('storage', 'Storage', 'select', ['32 GB', '64 GB', '128 GB', '256 GB', '512 GB']),
      attr('ram', 'RAM', 'select', ['2 GB', '4 GB', '6 GB', '8 GB', '12 GB']),
      attr('sim', 'SIM', 'select', ['Single', 'Dual', 'eSIM'])
    ]
  },
  'Electronics': {
    subcategories: ['Laptops & Computers', 'TVs & Audio', 'Cameras', 'Home Appliances', 'Gaming', 'Other Electronics'],
    attributes: [
      attr('brand', 'Brand', 'select', ['Dell', 'HP', 'Lenovo', 'Apple', 'Samsung', 'LG', 'Sony', 'Other']),
      attr('storage', 'Storage', 'select', ['32 GB', '64 GB', '128 GB', '256 GB', '512 GB']),
      attr('ram', 'RAM', 'select', ['2 GB', '4 GB', '6 GB', '8 GB', '12 GB']),
      attr('type', 'Type', 'text')
    ]
  },
  'Home & Furniture': {
    subcategories: ['Sofas & Chairs', 'Beds & Bedroom', 'Tables & Desks', 'Wardrobes & Storage', 'Kitchen & Dining', 'Home Decor'],
    attributes: [attr('material', 'Material', 'select', ['Wood', 'Fabric', 'Leather', 'Metal', 'Plastic', 'Other'])]
  },
  'Fashion': {
    subcategories: ["Men's Clothing", "Women's Clothing", 'Shoes', 'Bags & Luggage', 'Watches & Jewellery'],
    attributes: [
      attr('size', 'Size', 'text'),
      attr('gender', 'Gender', 'select', ['Men', 'Women', 'Unisex', 'Kids']),
      attr('brand', 'Brand', 'text')
    ]
  },
  'Beauty & Health': {
    subcategories: ['Beauty Products', 'Hair', 'Health & Fitness', 'Perfumes'],
    attributes: [attr('brand', 'Brand', 'text')]
  },
  'Jobs': {
    subcategories: ['Job Offers', 'CVs / Job Seekers'],
    attributes: [
      attr('jobType', 'Job type', 'select', ['Full-time', 'Part-time', 'Contract', 'Remote', 'Internship']),
      attr('employment', 'Employment details', 'text')
    ]
  },
  'Services': {
    subcategories: ['Home Services', 'Transport & Logistics', 'Tutoring & Lessons', 'Beauty Services', 'Events', 'Other Services'],
    attributes: [attr('serviceType', 'Service type', 'text')]
  },
  'Animals': {
    subcategories: ['Dogs', 'Cats', 'Birds', 'Fish', 'Livestock & Poultry', 'Pet Supplies'],
    attributes: [
      attr('breed', 'Breed', 'text'),
      attr('ageMonths', 'Age (months)', 'number'),
      attr('vaccinated', 'Vaccinated', 'select', ['Yes', 'No', 'Unknown'])
    ]
  },
  'Agriculture & Food': {
    subcategories: ['Farm Produce', 'Farm Equipment', 'Processed Food'],
    attributes: [attr('quantityUnit', 'Quantity / unit', 'text')]
  },
  'Sports & Leisure': {
    subcategories: ['Sports Equipment', 'Musical Instruments', 'Books & Education', 'Toys & Games', 'Baby & Kids'],
    attributes: [attr('ageGroup', 'Age group', 'text')]
  },
  'Other': {
    subcategories: ['Other Items'],
    attributes: []
  }
};

var CATEGORIES = Object.keys(TAXONOMY);

/* Mapping of the 9 former category names to the new taxonomy. */
var LEGACY_CATEGORY_MAP = {
  'Phones': { category: 'Phones & Tablets', subcategory: 'Mobile Phones' },
  'Cars': { category: 'Vehicles', subcategory: 'Cars' },
  'Furniture': { category: 'Home & Furniture', subcategory: 'Sofas & Chairs' },
  'Fashion': { category: 'Fashion', subcategory: "Men's Clothing" },
  'Electronics': { category: 'Electronics', subcategory: 'Other Electronics' },
  'Property': { category: 'Property', subcategory: 'Apartments & Flats' },
  'Jobs & Services': { category: 'Services', subcategory: 'Other Services' },
  'Animals': { category: 'Animals', subcategory: 'Dogs' },
  'Other': { category: 'Other', subcategory: 'Other Items' }
};

function taxonomyCategoryOf(listing) {
  if (!listing) { return ''; }
  if (listing.category && TAXONOMY[listing.category]) { return listing.category; }
  var mapped = LEGACY_CATEGORY_MAP[listing.category];
  return mapped ? mapped.category : (listing.category || '');
}

function taxonomySubcategoryOf(listing) {
  if (!listing) { return ''; }
  var cat = taxonomyCategoryOf(listing);
  if (listing.subcategory && TAXONOMY[cat] && TAXONOMY[cat].subcategories.indexOf(listing.subcategory) !== -1) {
    return listing.subcategory;
  }
  var mapped = LEGACY_CATEGORY_MAP[listing.category];
  if (mapped && mapped.category === cat) { return mapped.subcategory; }
  return listing.subcategory || '';
}

function attributesOf(listing) {
  return (listing && listing.attrs && typeof listing.attrs === 'object') ? listing.attrs : {};
}

function attrValue(listing, key) {
  var v = attributesOf(listing)[key];
  return v == null ? '' : v;
}

function subcategoriesOf(category) {
  return category && TAXONOMY[category] ? TAXONOMY[category].subcategories : [];
}

function attributesFor(category) {
  return category && TAXONOMY[category] ? TAXONOMY[category].attributes : [];
}

var CONDITIONS = ['New', 'Like new', 'Good', 'Fair', 'For parts/repair', 'Foreign Used', 'Local Used', 'Service'];
var SELLER_TYPES = ['Private', 'Business'];
var POSTED_WITHIN_OPTIONS = [
  { value: '', label: 'Any time' },
  { value: 'today', label: 'Today' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' }
];
var SORT_OPTIONS = [
  { value: 'featured', label: 'Featured first' },
  { value: 'newest', label: 'Newest' },
  { value: 'priceAsc', label: 'Price low to high' },
  { value: 'priceDesc', label: 'Price high to low' },
  { value: 'nearest', label: 'Nearest' },
  { value: 'mostViewed', label: 'Most viewed' },
  { value: 'mostContacted', label: 'Most contacted' },
  { value: 'mostPopular', label: 'Most popular (views + WhatsApp contacts — not sales, this site has no checkout)' }
];
var RADIUS_OPTIONS = [
  { value: '', label: 'All Ghana' },
  { value: '5', label: 'Within 5 km' },
  { value: '10', label: 'Within 10 km' },
  { value: '25', label: 'Within 25 km' },
  { value: '50', label: 'Within 50 km' },
  { value: '100', label: 'Within 100 km' }
];
var POPULARITY_THRESHOLD = 50;
var PAGE_SIZE = 12;
var FREE_LIMIT = 5;
var STORAGE_LISTINGS = 'annonces-ghana:my-listings:v1';
var STORAGE_VERIFICATION = 'annonces-ghana:verification:v1';
var STORAGE_SPONSOR_REQUESTS = 'annonces-ghana:sponsor-requests:v1';
var STORAGE_MESSAGES = 'annonces-ghana:messages:v1';
var STORAGE_BLOCKS = 'annonces-ghana:message-blocks:v1';
var STORAGE_REPORTS = 'annonces-ghana:message-reports:v1';
var STORAGE_LOCATION = 'annonces-ghana:location:v1';
var EXAMPLE_LABEL = 'EXAMPLE — demo data, no real seller';

/* ------------------------------------------------------------------ */
/* Demo listings: every one carries the EXAMPLE label, no phone.      */
/* ------------------------------------------------------------------ */
var DEMO_LISTINGS = [
  {
    id: 'demo-1', ref: 'AG-DEMO01', title: 'Toyota Corolla saloon car, automatic (example)',
    priceGhs: 85000, priceNote: '', category: 'Vehicles', subcategory: 'Cars', attrs: { brand: 'Toyota', model: 'Corolla', year: 2018, mileage: 68000, fuel: 'Petrol', transmission: 'Automatic', body: 'Sedan', registered: 'Yes' }, condition: 'Local Used',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'East Legon',
    description: 'Example car listing for demonstration only. No real vehicle, owner or viewing arrangement exists behind this listing.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: true, featured: true, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 180, contactCount: 22, createdAt: '2026-12-07T09:00:00.000Z'
  },
  {
    id: 'demo-2', ref: 'AG-DEMO02', title: 'Motorcycle, 125 cc, low mileage (example)',
    priceGhs: 9500, priceNote: '', category: 'Vehicles', subcategory: 'Motorcycles & Scooters', attrs: { brand: 'Yamaha', model: 'Example model', year: 2022, mileage: 12000, fuel: 'Petrol', transmission: 'Manual', body: 'Other', registered: 'Yes' }, condition: 'Foreign Used',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Asokwa',
    description: 'Example motorcycle listing for demonstration only. No real motorcycle or owner exists behind this listing.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 90, contactCount: 9, createdAt: '2026-12-05T10:00:00.000Z'
  },
  {
    id: 'demo-3', ref: 'AG-DEMO03', title: 'Two-bedroom apartment, gated compound (example)',
    priceGhs: 3500, priceNote: 'per month', category: 'Property', subcategory: 'Apartments & Flats', attrs: { propertyType: 'Apartment', bedrooms: '2', bathrooms: '2', furnished: 'Furnished' }, condition: 'Service',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'East Legon',
    description: 'Example property listing for demonstration only. No real apartment, landlord or viewing exists behind this listing. Always view a property in person before paying anything.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: true, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 140, contactCount: 18, createdAt: '2026-12-06T11:00:00.000Z'
  },
  {
    id: 'demo-4', ref: 'AG-DEMO04', title: 'Four-bedroom house with compound (example)',
    priceGhs: 420000, priceNote: '', category: 'Property', subcategory: 'Houses', attrs: { propertyType: 'House', bedrooms: '4', bathrooms: '3', furnished: 'Unfurnished' }, condition: 'New',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Kwadaso',
    description: 'Example house listing for demonstration only. No real house or owner exists behind this listing.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 55, contactCount: 4, createdAt: '2026-11-28T10:00:00.000Z'
  },
  {
    id: 'demo-5', ref: 'AG-DEMO05', title: 'Smartphone, 128 GB storage, good battery (example)',
    priceGhs: 2850, priceNote: '', category: 'Phones & Tablets', subcategory: 'Mobile Phones', attrs: { brand: 'Samsung', model: 'Example model', storage: '128 GB', ram: '8 GB', sim: 'Dual' }, condition: 'Good',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Madina',
    description: 'Example phone listing for layout and filter demonstration only. Screen, battery and storage are described as examples, not as a real item for sale.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: true, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 210, contactCount: 26, createdAt: '2026-12-07T08:00:00.000Z'
  },
  {
    id: 'demo-6', ref: 'AG-DEMO06', title: 'Tablet, 256 GB, with case (example)',
    priceGhs: 3200, priceNote: '', category: 'Phones & Tablets', subcategory: 'Tablets', attrs: { brand: 'Apple', model: 'Example model', storage: '256 GB', ram: '8 GB', sim: 'eSIM' }, condition: 'Like new',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Osu',
    description: 'Example tablet listing for demonstration only. No real tablet is offered.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 80, contactCount: 5, createdAt: '2026-12-03T10:00:00.000Z'
  },
  {
    id: 'demo-7', ref: 'AG-DEMO07', title: 'Laptop, 512 GB storage, 8 GB RAM (example)',
    priceGhs: 3400, priceNote: '', category: 'Electronics', subcategory: 'Laptops & Computers', attrs: { brand: 'Dell', storage: '512 GB', ram: '8 GB', type: 'Laptop' }, condition: 'Like new',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Adum',
    description: 'Example laptop listing for demonstration only. No real laptop is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: true, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 120, contactCount: 11, createdAt: '2026-12-01T10:00:00.000Z'
  },
  {
    id: 'demo-8', ref: 'AG-DEMO08', title: 'Smart television, large screen (example)',
    priceGhs: 2100, priceNote: '', category: 'Electronics', subcategory: 'TVs & Audio', attrs: { brand: 'Samsung', type: 'TV' }, condition: 'Good',
    region: 'Western', city: 'Takoradi', neighbourhood: 'Market Circle',
    description: 'Example electronics listing for demonstration only. Screen size and features are illustrative and no real television is offered.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 60, contactCount: 4, createdAt: '2026-11-22T10:00:00.000Z'
  },
  {
    id: 'demo-9', ref: 'AG-DEMO09', title: 'Three-seater fabric sofa (example)',
    priceGhs: 1200, priceNote: '', category: 'Home & Furniture', subcategory: 'Sofas & Chairs', attrs: { material: 'Fabric' }, condition: 'Like new',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Madina',
    description: 'Example furniture listing for demonstration only. Dimensions and condition are illustrative and no real sofa is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: true, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 45, contactCount: 3, createdAt: '2026-11-20T10:00:00.000Z'
  },
  {
    id: 'demo-10', ref: 'AG-DEMO10', title: 'Wooden double bed frame (example)',
    priceGhs: 950, priceNote: '', category: 'Home & Furniture', subcategory: 'Beds & Bedroom', attrs: { material: 'Wood' }, condition: 'New',
    region: 'Central', city: 'Cape Coast', neighbourhood: '',
    description: 'Example bed listing for demonstration only, in Cape Coast (city only, no neighbourhood level recorded). No real bed is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 30, contactCount: 2, createdAt: '2026-11-15T10:00:00.000Z'
  },
  {
    id: 'demo-11', ref: 'AG-DEMO11', title: "Men's shoes, size 42 (example)",
    priceGhs: 320, priceNote: '', category: 'Fashion', subcategory: 'Shoes', attrs: { size: '42', gender: 'Men', brand: 'Unbranded (example)' }, condition: 'New',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'East Legon',
    description: 'Example fashion listing for demonstration only. Size and condition are illustrative and no real shoes are offered.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 40, contactCount: 3, createdAt: '2026-12-04T10:00:00.000Z'
  },
  {
    id: 'demo-12', ref: 'AG-DEMO12', title: "Women's dress, size M (example)",
    priceGhs: 180, priceNote: '', category: 'Fashion', subcategory: "Women's Clothing", attrs: { size: 'M', gender: 'Women', brand: 'Unbranded (example)' }, condition: 'New',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Osu',
    description: 'Example fashion listing for demonstration only. Sizes and fabric are illustrative and no real clothing is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 35, contactCount: 2, createdAt: '2026-11-18T10:00:00.000Z'
  },
  {
    id: 'demo-13', ref: 'AG-DEMO13', title: 'Perfume, 50 ml bottle (example)',
    priceGhs: 240, priceNote: '', category: 'Beauty & Health', subcategory: 'Perfumes', attrs: { brand: 'Example brand' }, condition: 'New',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Spintex',
    description: 'Example beauty listing for demonstration only. No real perfume is offered.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 25, contactCount: 1, createdAt: '2026-11-12T10:00:00.000Z'
  },
  {
    id: 'demo-14', ref: 'AG-DEMO14', title: 'Office assistant job offer (example, no salary stated)',
    priceGhs: 0, priceNote: 'no salary stated', category: 'Jobs', subcategory: 'Job Offers', attrs: { jobType: 'Full-time', employment: 'Office role in Accra (example)' }, condition: 'Service',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Cantonments',
    description: 'Example job listing for demonstration only. No salary is stated and no real job is offered. Never pay anyone to get a job.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 150, contactCount: 12, createdAt: '2026-12-06T09:00:00.000Z'
  },
  {
    id: 'demo-15', ref: 'AG-DEMO15', title: 'Plumbing repairs and installations (example)',
    priceGhs: 150, priceNote: 'starting price', category: 'Services', subcategory: 'Home Services', attrs: { serviceType: 'Plumbing' }, condition: 'Service',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Bantama',
    description: 'Example service listing for demonstration only. No real tradesperson is behind this listing. Agree the job and price in person before work starts.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 70, contactCount: 6, createdAt: '2026-12-02T10:00:00.000Z'
  },
  {
    id: 'demo-16', ref: 'AG-DEMO16', title: 'Maths tutoring for secondary school (example)',
    priceGhs: 80, priceNote: 'per hour', category: 'Services', subcategory: 'Tutoring & Lessons', attrs: { serviceType: 'Tutoring' }, condition: 'Service',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Santasi',
    description: 'Example tutoring listing for demonstration only. No real tutor is behind this listing.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 48, contactCount: 4, createdAt: '2026-11-25T10:00:00.000Z'
  },
  {
    id: 'demo-17', ref: 'AG-DEMO17', title: 'Healthy puppies, vaccinated (example)',
    priceGhs: 900, priceNote: '', category: 'Animals', subcategory: 'Dogs', attrs: { breed: 'Local breed (example)', ageMonths: 3, vaccinated: 'Yes' }, condition: 'Good',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Adenta',
    description: 'Example animal listing for demonstration only. No real animals are offered. Always see an animal in person and check its health records before agreeing anything.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: true, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 110, contactCount: 8, createdAt: '2026-12-05T09:00:00.000Z'
  },
  {
    id: 'demo-18', ref: 'AG-DEMO18', title: 'Goats for sale, farm stock (example)',
    priceGhs: 450, priceNote: 'each', category: 'Animals', subcategory: 'Livestock & Poultry', attrs: { breed: 'Local breed (example)', ageMonths: 8, vaccinated: 'Unknown' }, condition: 'Good',
    region: 'Northern', city: 'Tamale', neighbourhood: '',
    description: 'Example livestock listing for demonstration only, in Tamale (city only). No real animals are offered.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 38, contactCount: 2, createdAt: '2026-11-19T10:00:00.000Z'
  },
  {
    id: 'demo-19', ref: 'AG-DEMO19', title: 'Maize, bagged farm produce (example)',
    priceGhs: 600, priceNote: 'per bag', category: 'Agriculture & Food', subcategory: 'Farm Produce', attrs: { quantityUnit: 'Bag (example)' }, condition: 'Good',
    region: 'Volta', city: 'Ho', neighbourhood: '',
    description: 'Example farm produce listing for demonstration only, in Ho (city only). No real produce is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 28, contactCount: 1, createdAt: '2026-11-16T10:00:00.000Z'
  },
  {
    id: 'demo-20', ref: 'AG-DEMO20', title: 'Farm water pump (example)',
    priceGhs: 2800, priceNote: '', category: 'Agriculture & Food', subcategory: 'Farm Equipment', attrs: { quantityUnit: '1 unit' }, condition: 'Foreign Used',
    region: 'Bono', city: 'Sunyani', neighbourhood: '',
    description: 'Example farm equipment listing for demonstration only, in Sunyani (city only). No real equipment is offered.',
    sellerName: 'Example Seller', sellerType: 'business', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 33, contactCount: 2, createdAt: '2026-11-10T10:00:00.000Z'
  },
  {
    id: 'demo-21', ref: 'AG-DEMO21', title: 'Acoustic guitar for beginners (example)',
    priceGhs: 1100, priceNote: '', category: 'Sports & Leisure', subcategory: 'Musical Instruments', attrs: { ageGroup: 'Adults' }, condition: 'Good',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Labone',
    description: 'Example instrument listing for demonstration only. No real instrument is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 42, contactCount: 3, createdAt: '2026-11-21T10:00:00.000Z'
  },
  {
    id: 'demo-22', ref: 'AG-DEMO22', title: 'Children story books, set of five (example)',
    priceGhs: 60, priceNote: '', category: 'Sports & Leisure', subcategory: 'Books & Education', attrs: { ageGroup: 'Kids' }, condition: 'Fair',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Achimota',
    description: 'Example books listing for demonstration only. No real books are offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 22, contactCount: 1, createdAt: '2026-11-08T10:00:00.000Z'
  },
  {
    id: 'demo-23', ref: 'AG-DEMO23', title: 'Used bicycle, needs repair (example)',
    priceGhs: 450, priceNote: '', category: 'Other', subcategory: 'Other Items', attrs: {}, condition: 'For parts/repair',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Dansoman',
    description: 'Example listing for demonstration only. No real bicycle is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 18, contactCount: 0, createdAt: '2026-11-05T10:00:00.000Z'
  },
  {
    id: 'demo-24', ref: 'AG-DEMO24', title: 'Front-load washing machine (example)',
    priceGhs: 1750, priceNote: '', category: 'Electronics', subcategory: 'Home Appliances', attrs: { brand: 'Samsung', type: 'Washing machine' }, condition: 'Like new',
    region: 'Western', city: 'Takoradi', neighbourhood: 'Anaji',
    description: 'Example appliance listing for demonstration only. Capacity and condition are illustrative and no real machine is offered.',
    sellerName: 'Example Seller', sellerType: 'private', verifiedSeller: false, phone: null, pinned: false, featured: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: '', viewCount: 52, contactCount: 3, createdAt: '2026-12-04T10:00:00.000Z'
  }
];

var INTERNAL_PACKS = [
  { name: 'Pin for 7 days', benefit: 'Listing pinned near the top of search results for 7 days.', priceLabel: 'Price to confirm' },
  { name: 'Pin for 30 days', benefit: 'Listing pinned near the top of search results for 30 days.', priceLabel: 'Price to confirm' },
  { name: 'Highlight for 7 days', benefit: 'Visual highlight (gold border) on search results for 7 days.', priceLabel: 'Price to confirm' },
  { name: 'Highlight for 30 days', benefit: 'Visual highlight (gold border) on search results for 30 days.', priceLabel: 'Price to confirm' },
  { name: 'Pin + Highlight for 30 days', benefit: 'Pinned position and visual highlight together for 30 days.', priceLabel: 'Price to confirm' }
];

var INTERNAL_DURATION_PACKS = [
  { days: 1, name: 'Internal sponsoring — 1 day', benefit: 'Pin or highlight for 1 day.', priceLabel: 'Price to confirm' },
  { days: 3, name: 'Internal sponsoring — 3 days', benefit: 'Pin or highlight for 3 days.', priceLabel: 'Price to confirm' },
  { days: 7, name: 'Internal sponsoring — 7 days', benefit: 'Pin or highlight for 7 days.', priceLabel: 'Price to confirm' }
];

var EXTERNAL_MODEL_PACKS = [
  { name: 'Starter', benefit: 'External ads on Google, Chrome and Meta, targeted by region in Ghana.', priceLabel: 'Price to confirm' },
  { name: 'Pro', benefit: 'External ads on Google, Chrome and Meta, targeted by region in Ghana. Wider reach than Starter.', priceLabel: 'Price to confirm' },
  { name: 'Premium', benefit: 'External ads on Google, Chrome and Meta, targeted by region in Ghana. Widest reach of the model packs.', priceLabel: 'Price to confirm' }
];

var EXTERNAL_PACKS = [
  { name: 'Local boost', benefit: 'Ads shown to people in one neighbourhood / city, on Google and Meta (stub only).', priceLabel: 'Price to confirm' },
  { name: 'City boost', benefit: 'Ads shown across one city, on Google and Meta (stub only).', priceLabel: 'Price to confirm' },
  { name: 'Regional boost', benefit: 'Ads shown across one region, on Google and Meta (stub only).', priceLabel: 'Price to confirm' }
];

/* ------------------------------------------------------------------ */
/* Pure functions — also exported for testing (see bottom of file).   */
/* ------------------------------------------------------------------ */

function digitsFromPhone(phone) {
  if (typeof phone !== 'string') { return null; }
  if (!/^[+0-9\s\-()]+$/.test(phone)) { return null; }
  var digits = phone.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) { return null; }
  if (digits.charAt(0) === '0') {
    var rest = digits.slice(1);
    if (rest.length < 8) { return null; }
    return '233' + rest;
  }
  return digits;
}

function buildWhatsAppUrl(phone, listing) {
  if (!listing || !listing.title || !listing.ref) { return null; }
  var place = listing.neighbourhood || listing.city;
  if (!place) { return null; }
  var digits = digitsFromPhone(phone);
  if (!digits) { return null; }
  var priceText = formatGHS(listing.priceGhs);
  if (listing.priceNote) { priceText += ' ' + listing.priceNote; }
  var message = 'Hello, I saw your listing on Annonces Ghana: "' + listing.title + '" — ' + priceText +
    ' (Ref: ' + listing.ref + ') in ' + place +
    '. Is it still available for hand-to-hand pickup?';
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
}

function splitBudgetPesewas(amountPesewas) {
  if (typeof amountPesewas !== 'number' || !Number.isInteger(amountPesewas)) {
    throw new TypeError('amountPesewas must be a whole number of pesewas');
  }
  if (amountPesewas < 0) { throw new RangeError('amountPesewas must not be negative'); }
  var commission = Math.floor(amountPesewas * 5 / 100);
  return { commission: commission, ads: amountPesewas - commission };
}

function formatGHS(amountGhs) {
  var n = Number(amountGhs);
  if (!Number.isFinite(n)) { return 'Price to confirm'; }
  return n.toLocaleString('en-US') + ' GHS';
}

function ghsToPesewas(amountGhs) {
  var n = Number(amountGhs);
  if (!Number.isFinite(n)) { return null; }
  return Math.round(n * 100);
}

/* ------------------------------------------------------------------ */
/* Proximity (APPROXIMATE centroids) and popularity (proxy counts).   */
/* Distances are from a neighbourhood / city centre, never a seller's */
/* precise address. Popularity is views + WhatsApp contacts only —    */
/* not sales: this site has no checkout.                              */
/* ------------------------------------------------------------------ */

function haversineKm(lat1, lon1, lat2, lon2) {
  var R = 6371;
  var toRad = Math.PI / 180;
  var dLat = (lat2 - lat1) * toRad;
  var dLon = (lon2 - lon1) * toRad;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.sqrt(a));
}

function listingCentroid(listing) {
  if (!listing) { return null; }
  if (listing.neighbourhood && CENTROIDS[listing.neighbourhood]) { return CENTROIDS[listing.neighbourhood]; }
  if (listing.city && CENTROIDS[listing.city]) { return CENTROIDS[listing.city]; }
  var capital = REGION_CAPITALS[listing.region];
  if (capital && CENTROIDS[capital]) { return CENTROIDS[capital]; }
  return null;
}

function placeCentroid(region, city, neighbourhood) {
  return listingCentroid({ region: region, city: city, neighbourhood: neighbourhood });
}

function listingDistanceKm(listing, userLoc) {
  if (!userLoc || typeof userLoc.lat !== 'number' || typeof userLoc.lon !== 'number') { return null; }
  var c = listingCentroid(listing);
  if (!c) { return null; }
  return haversineKm(userLoc.lat, userLoc.lon, c[0], c[1]);
}

function popularityScore(viewCount, contactCount) {
  return (Number(viewCount) || 0) + 5 * (Number(contactCount) || 0);
}

function isPopular(listingOrStats) {
  if (!listingOrStats) { return false; }
  var counts = effectiveCounts(listingOrStats);
  return popularityScore(counts.viewCount, counts.contactCount) >= POPULARITY_THRESHOLD;
}

function normalizeCondition(condition) {
  if (condition === 'For parts / repair') { return 'For parts/repair'; }
  if (condition === 'Service (no condition)') { return 'Service'; }
  return condition || '';
}

function placeLabel(listing) {
  var parts = [];
  if (listing.neighbourhood) { parts.push(listing.neighbourhood); }
  if (listing.city) { parts.push(listing.city); }
  if (listing.region) { parts.push(listing.region); }
  return parts.join(', ');
}

function sellerTypeLabel(listing) {
  var t = (listing.sellerType || '').toLowerCase();
  return t === 'business' ? 'Business' : 'Private';
}

/* Local popularity counters (this browser only). Demo listings carry
   explicit demo view/contact counts; local increments add to them.
   These are demo counts, not real sales. */
var STORAGE_STATS = 'annonces-ghana:stats:v1';
var savedUserLoc = null;
var savedGeoMessage = '';

function loadStats() {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') { return {}; }
  var s = loadJson(STORAGE_STATS, {});
  return s && typeof s === 'object' ? s : {};
}

function saveStats(stats) { saveJson(STORAGE_STATS, stats); }

function effectiveCounts(listing) {
  var baseViews = Number(listing.viewCount) || 0;
  var baseContacts = Number(listing.contactCount) || 0;
  var stats = loadStats();
  var local = (listing && listing.id && stats[listing.id]) ? stats[listing.id] : null;
  if (local) {
    baseViews += Number(local.viewCount) || 0;
    baseContacts += Number(local.contactCount) || 0;
  }
  return { viewCount: baseViews, contactCount: baseContacts, score: popularityScore(baseViews, baseContacts) };
}

function recordView(listingId) {
  if (!listingId) { return; }
  var stats = loadStats();
  var entry = stats[listingId] || { viewCount: 0, contactCount: 0 };
  entry.viewCount = (Number(entry.viewCount) || 0) + 1;
  stats[listingId] = entry;
  saveStats(stats);
}

function recordContact(listingId) {
  if (!listingId) { return; }
  var stats = loadStats();
  var entry = stats[listingId] || { viewCount: 0, contactCount: 0 };
  entry.contactCount = (Number(entry.contactCount) || 0) + 1;
  stats[listingId] = entry;
  saveStats(stats);
}

/* One delegated listener for WhatsApp contact clicks: records 1
   contact without breaking the link. Registered once at startup. */
var contactListenerRegistered = false;
function registerContactListener() {
  if (contactListenerRegistered || typeof document === 'undefined') { return; }
  contactListenerRegistered = true;
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[data-contact-id]') : null;
    if (!link) { return; }
    recordContact(link.getAttribute('data-contact-id'));
  });
}

function generateReference(existingRefs) {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var ref = '';
  var attempts = 0;
  do {
    ref = 'AG-';
    for (var i = 0; i < 6; i++) {
      ref += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    attempts++;
  } while (existingRefs && existingRefs.indexOf(ref) !== -1 && attempts < 50);
  return ref;
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ------------------------------------------------------------------ */
/* Storage (localStorage only — this browser only)                    */
/* ------------------------------------------------------------------ */

function loadJson(key, fallback) {
  try {
    var raw = window.localStorage.getItem(key);
    if (!raw) { return fallback; }
    var parsed = JSON.parse(raw);
    return parsed == null ? fallback : parsed;
  } catch (e) { return fallback; }
}

function saveJson(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable: keep in-memory behaviour only */ }
}

function loadUserListings() {
  var list = loadJson(STORAGE_LISTINGS, []);
  return Array.isArray(list) ? list : [];
}

function saveUserListings(list) { saveJson(STORAGE_LISTINGS, list); }

function activeUserListings() {
  return loadUserListings().filter(function (l) { return l.status === 'active'; });
}

function allListings() {
  return DEMO_LISTINGS.concat(loadUserListings());
}

function findListing(id) {
  var all = allListings();
  for (var i = 0; i < all.length; i++) {
    if (all[i].id === id) { return all[i]; }
  }
  return null;
}

function loadVerification() { return loadJson(STORAGE_VERIFICATION, null); }
function saveVerification(v) { saveJson(STORAGE_VERIFICATION, v); }
function loadSponsorRequests() {
  var list = loadJson(STORAGE_SPONSOR_REQUESTS, []);
  return Array.isArray(list) ? list : [];
}
function saveSponsorRequests(list) { saveJson(STORAGE_SPONSOR_REQUESTS, list); }


/* ------------------------------------------------------------------ */
/* Demo messaging + saved location (localStorage only, this browser)  */
/* No message is sent to another phone. No seller reply is invented.  */
/* ------------------------------------------------------------------ */

function loadMessageStore() {
  var store = loadJson(STORAGE_MESSAGES, null);
  if (!store || typeof store !== 'object') { return { conversations: [], messages: [] }; }
  return {
    conversations: Array.isArray(store.conversations) ? store.conversations : [],
    messages: Array.isArray(store.messages) ? store.messages : []
  };
}
function saveMessageStore(store) { saveJson(STORAGE_MESSAGES, store); }

function loadBlocks() { var l = loadJson(STORAGE_BLOCKS, []); return Array.isArray(l) ? l : []; }
function saveBlocks(l) { saveJson(STORAGE_BLOCKS, l); }
function isBlocked(conversationId) { return loadBlocks().indexOf(conversationId) !== -1; }
function loadReports() { var l = loadJson(STORAGE_REPORTS, []); return Array.isArray(l) ? l : []; }
function saveReports(l) { saveJson(STORAGE_REPORTS, l); }
function isReported(conversationId) { return loadReports().indexOf(conversationId) !== -1; }

function conversationIdFor(listingId) { return 'conv-' + listingId; }

function ensureConversation(listing) {
  var store = loadMessageStore();
  var id = conversationIdFor(listing.id);
  var conv = null;
  store.conversations.forEach(function (c) { if (c.id === id) { conv = c; } });
  if (!conv) {
    conv = {
      id: id, listingId: listing.id, listingTitle: listing.title,
      listingRef: listing.ref, sellerName: listing.sellerName,
      priceGhs: listing.priceGhs, place: placeLabel(listing),
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    store.conversations.push(conv);
    saveMessageStore(store);
  }
  return conv;
}

function messagesFor(conversationId) {
  return loadMessageStore().messages.filter(function (m) { return m.conversationId === conversationId; })
    .sort(function (a, b) { return String(a.createdAt).localeCompare(String(b.createdAt)); });
}

function unreadDemoCount() {
  var store = loadMessageStore();
  var count = 0;
  store.messages.forEach(function (m) { if (m.sender === 'seller' && !m.read) { count++; } });
  return count;
}

function sendDemoMessage(listing, body) {
  var text = String(body || '').trim();
  if (!text) { return null; }
  var conv = ensureConversation(listing);
  var store = loadMessageStore();
  var msg = {
    id: 'msg-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
    conversationId: conv.id, listingId: listing.id, sender: 'me',
    body: text.slice(0, 1000), createdAt: new Date().toISOString(), read: true
  };
  store.messages.push(msg);
  store.conversations.forEach(function (c) { if (c.id === conv.id) { c.updatedAt = msg.createdAt; } });
  saveMessageStore(store);
  return msg;
}

function loadLocationPref() { return loadJson(STORAGE_LOCATION, null); }
function saveLocationPref(pref) { saveJson(STORAGE_LOCATION, pref); }
function restoreLocationPreference() {
  if (savedUserLoc) { return; }
  var pref = loadLocationPref();
  if (!pref || !pref.region) { return; }
  var c = placeCentroid(pref.region, pref.city, pref.neighbourhood);
  if (c) {
    savedUserLoc = { lat: c[0], lon: c[1], label: 'Saved area centre (approximate)' };
    savedGeoMessage = 'Using your saved area centre (approximate). Distances are from neighbourhood centres.';
  }
}

function listingsBySeller(sellerName) {
  return allListings().filter(function (l) { return l.sellerName === sellerName && l.status === 'active'; });
}

function specChipsHtml(listing) {
  var chips = [];
  var attrs = attributesOf(listing);
  attributesFor(taxonomyCategoryOf(listing)).forEach(function (a) {
    var v = attrs[a.key];
    if (v != null && v !== '') { chips.push(a.label + ': ' + v); }
  });
  if (listing.condition) { chips.push('Condition: ' + normalizeCondition(listing.condition)); }
  if (taxonomySubcategoryOf(listing)) { chips.push(taxonomySubcategoryOf(listing)); }
  if (chips.length === 0) { return ''; }
  return '<div class="spec-chips" aria-label="Listing details">' + chips.map(function (c) {
    return '<span class="spec-chip">' + escapeHtml(c) + '</span>';
  }).join('') + '</div>';
}

function messageButton(listing) {
  if (!listing.isDemo) {
    return '<span class="btn btn-secondary btn-disabled" aria-disabled="true">Message — this is your listing</span>';
  }
  return '<a class="btn btn-secondary" href="#/messages/' + encodeURIComponent(listing.id) + '">Message seller (demo)</a>' +
    '<p class="small">Demo messaging: messages stay in this browser only and are not sent to another phone. No reply will arrive in this demo.</p>';
}

/* ------------------------------------------------------------------ */
/* Shared rendering helpers                                           */
/* ------------------------------------------------------------------ */


function regionOptions(selected) {
  var html = '<option value="">All regions</option>';
  Object.keys(GEO).forEach(function (region) {
    html += '<option value="' + escapeHtml(region) + '"' + (region === selected ? ' selected' : '') + '>' + escapeHtml(region) + '</option>';
  });
  return html;
}

function cityOptions(region, selected) {
  var html = '<option value="">All cities</option>';
  if (region && GEO[region]) {
    Object.keys(GEO[region]).forEach(function (city) {
      html += '<option value="' + escapeHtml(city) + '"' + (city === selected ? ' selected' : '') + '>' + escapeHtml(city) + '</option>';
    });
  }
  return html;
}

function neighbourhoodOptions(region, city, selected) {
  var html = '<option value="">All neighbourhoods</option>';
  if (region && city && GEO[region] && GEO[region][city]) {
    GEO[region][city].forEach(function (n) {
      html += '<option value="' + escapeHtml(n) + '"' + (n === selected ? ' selected' : '') + '>' + escapeHtml(n) + '</option>';
    });
  }
  return html;
}

function categoryOptions(selected, includeAll) {
  var html = includeAll ? '<option value="">All categories</option>' : '<option value="">Choose a category</option>';
  CATEGORIES.forEach(function (c) {
    html += '<option value="' + escapeHtml(c) + '"' + (c === selected ? ' selected' : '') + '>' + escapeHtml(c) + '</option>';
  });
  return html;
}

function conditionOptions(selected) {
  var html = '<option value="">Choose condition</option>';
  CONDITIONS.forEach(function (c) {
    html += '<option value="' + escapeHtml(c) + '"' + (c === selected ? ' selected' : '') + '>' + escapeHtml(c) + '</option>';
  });
  return html;
}

function subcategoryOptions(category, selected, includeAll) {
  var subs = subcategoriesOf(category);
  var html = includeAll ? '<option value="">All subcategories</option>' : '<option value="">Choose a subcategory</option>';
  subs.forEach(function (s) {
    html += '<option value="' + escapeHtml(s) + '"' + (s === selected ? ' selected' : '') + '>' + escapeHtml(s) + '</option>';
  });
  return html;
}

function selectOptions(options, selected, allLabel) {
  var html = allLabel ? '<option value="">' + escapeHtml(allLabel) + '</option>' : '';
  options.forEach(function (o) {
    var value = typeof o === 'string' ? o : o.value;
    var label = typeof o === 'string' ? o : o.label;
    html += '<option value="' + escapeHtml(value) + '"' + (String(value) === String(selected) ? ' selected' : '') + '>' + escapeHtml(label) + '</option>';
  });
  return html;
}

/* Render dynamic attribute filter fields for a category. Number
   attributes get a min/max range (e.g. yearMin/yearMax,
   mileageMin/mileageMax); select/text attributes get one field. */
function attrFilterFields(category, values) {
  values = values || {};
  return attributesFor(category).map(function (a) {
    var id = 'f-attr-' + a.key;
    if (a.type === 'number') {
      return '<div class="field"><label for="' + id + '-min">' + escapeHtml(a.label) + ' (min)</label>' +
        '<input id="' + id + '-min" data-attr-key="' + escapeHtml(a.key) + '" data-attr-bound="min" type="number" value="' + escapeHtml(values[a.key + 'Min'] || '') + '"></div>' +
        '<div class="field"><label for="' + id + '-max">' + escapeHtml(a.label) + ' (max)</label>' +
        '<input id="' + id + '-max" data-attr-key="' + escapeHtml(a.key) + '" data-attr-bound="max" type="number" value="' + escapeHtml(values[a.key + 'Max'] || '') + '"></div>';
    }
    if (a.type === 'select') {
      return '<div class="field"><label for="' + id + '">' + escapeHtml(a.label) + '</label><select id="' + id + '" data-attr-key="' + escapeHtml(a.key) + '">' +
        '<option value="">Any</option>' + a.options.map(function (o) {
          return '<option value="' + escapeHtml(o) + '"' + (values[a.key] === o ? ' selected' : '') + '>' + escapeHtml(o) + '</option>';
        }).join('') + '</select></div>';
    }
    return '<div class="field"><label for="' + id + '">' + escapeHtml(a.label) + '</label>' +
      '<input id="' + id + '" data-attr-key="' + escapeHtml(a.key) + '" type="text" value="' + escapeHtml(values[a.key] || '') + '"></div>';
  }).join('');
}

/* Render dynamic attribute fields for the publish form. */
function attrPublishFields(category, values) {
  values = values || {};
  return attributesFor(category).map(function (a) {
    var id = 'p-attr-' + a.key;
    var val = values[a.key] == null ? '' : values[a.key];
    if (a.type === 'select') {
      return '<div class="field"><label for="' + id + '">' + escapeHtml(a.label) + '</label><select id="' + id + '" data-attr-key="' + escapeHtml(a.key) + '">' +
        '<option value="">Choose (optional)</option>' + a.options.map(function (o) {
          return '<option value="' + escapeHtml(o) + '"' + (String(val) === o ? ' selected' : '') + '>' + escapeHtml(o) + '</option>';
        }).join('') + '</select></div>';
    }
    if (a.type === 'number') {
      var extra = a.key === 'year' ? ' min="1990" max="2027"' : ' min="0"';
      return '<div class="field"><label for="' + id + '">' + escapeHtml(a.label) + '</label>' +
        '<input id="' + id + '" data-attr-key="' + escapeHtml(a.key) + '" type="number"' + extra + ' value="' + escapeHtml(val) + '"></div>';
    }
    return '<div class="field"><label for="' + id + '">' + escapeHtml(a.label) + '</label>' +
      '<input id="' + id + '" data-attr-key="' + escapeHtml(a.key) + '" type="text" maxlength="60" value="' + escapeHtml(val) + '"></div>';
  }).join('');
}

function readAttrInputs(container) {
  var attrs = {};
  if (!container) { return attrs; }
  var inputs = container.querySelectorAll('[data-attr-key]');
  inputs.forEach(function (input) {
    var key = input.getAttribute('data-attr-key');
    var bound = input.getAttribute('data-attr-bound');
    var val = (input.value || '').trim();
    if (!val) { return; }
    if (bound) {
      attrs[key + (bound === 'min' ? 'Min' : 'Max')] = val;
    } else {
      attrs[key] = val;
    }
  });
  return attrs;
}

function attrRowsHtml(listing) {
  var attrs = attributesOf(listing);
  var defs = attributesFor(taxonomyCategoryOf(listing));
  var rows = defs.map(function (a) {
    var v = attrs[a.key];
    if (v == null || v === '') { return ''; }
    return '<dt>' + escapeHtml(a.label) + '</dt><dd>' + escapeHtml(v) + '</dd>';
  }).join('');
  var known = defs.map(function (a) { return a.key; });
  Object.keys(attrs).forEach(function (k) {
    if (known.indexOf(k) === -1 && attrs[k] !== '' && attrs[k] != null) {
      rows += '<dt>' + escapeHtml(k) + '</dt><dd>' + escapeHtml(attrs[k]) + '</dd>';
    }
  });
  return rows;
}

function photoPlaceholder(listing, large) {
  return '<div class="photo-placeholder' + (large ? ' large' : '') + '" aria-hidden="true">' +
    escapeHtml(taxonomyCategoryOf(listing)) + ' · No photo — illustration only</div>';
}

function whatsappButton(listing) {
  if (listing.isDemo) {
    return '<span class="btn btn-disabled" aria-disabled="true">WhatsApp — unavailable for this example</span>' +
      '<p class="small">' + escapeHtml(listing.exampleLabel) + '. This example has no real seller contact, so the WhatsApp button is disabled.</p>';
  }
  var url = listing.phone ? buildWhatsAppUrl(listing.phone, listing) : null;
  if (listing.status === 'sold') {
    return '<span class="btn btn-disabled" aria-disabled="true">Marked as sold</span>';
  }
  if (!url) {
    return '<span class="btn btn-disabled" aria-disabled="true">WhatsApp — no number added</span>' +
      '<p class="small">This seller did not add a WhatsApp number, so direct WhatsApp contact is not available for this listing.</p>';
  }
  return '<a class="btn" data-contact-id="' + escapeHtml(listing.id) + '" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Contact on WhatsApp</a>' +
    '<p class="small">Opens WhatsApp with a pre-filled message (title, price, reference, neighbourhood). Meet hand to hand. No payment is taken here.</p>';
}

function popularityLine(listing) {
  var c = effectiveCounts(listing);
  var note = listing.isDemo ? ' (demo counts, not real sales)' : '';
  return '<p class="small popularity">' + c.viewCount + ' views · ' + c.contactCount + ' WhatsApp contacts' + note +
    ' · Popularity score ' + c.score + ' (views + 5 × contacts). Popularity is a proxy only — not sales, this site has no checkout.</p>';
}

function listingCard(listing, userLoc) {
  var priceText = formatGHS(listing.priceGhs) + (listing.priceNote ? ' ' + escapeHtml(listing.priceNote) : '');
  var badges = '';
  if (listing.isDemo) {
    badges += '<span class="badge badge-example">' + escapeHtml(listing.exampleLabel) + '</span> ';
  } else {
    badges += '<span class="badge badge-mine">Your listing — this browser only</span> ';
  }
  if (listing.pinned) {
    badges += '<span class="badge badge-pinned">Pinned' + (listing.isDemo ? ' (demo example)' : ' (demo, local only)') + '</span> ';
  }
  if (listing.featured) {
    badges += '<span class="badge badge-featured">Featured</span> ';
  }
  if (listing.verifiedSeller) {
    badges += '<span class="badge badge-verified">Verified seller</span> ';
  }
  if (isPopular(listing)) {
    badges += '<span class="badge badge-popular">Popular</span> ';
  }
  if (listing.status === 'sold') {
    badges += '<span class="badge badge-sold">Sold</span> ';
  }
  var action;
  if (listing.isDemo) {
    action = '<span class="btn btn-disabled btn-small" aria-disabled="true">WhatsApp — unavailable for this example</span>';
  } else if (listing.status === 'sold') {
    action = '<span class="btn btn-disabled btn-small" aria-disabled="true">Marked as sold</span>';
  } else {
    var url = listing.phone ? buildWhatsAppUrl(listing.phone, listing) : null;
    action = url
      ? '<a class="btn btn-small" data-contact-id="' + escapeHtml(listing.id) + '" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Contact on WhatsApp</a>'
      : '<span class="btn btn-disabled btn-small" aria-disabled="true">WhatsApp — no number added</span>';
  }
  var dist = userLoc ? listingDistanceKm(listing, userLoc) : null;
  var distHtml = dist == null ? '' : '<p class="distance">≈ ' + Math.round(dist) + ' km (approximate, from neighbourhood centre)</p>';
  var sub = taxonomySubcategoryOf(listing);
  return '<article class="card' + (listing.pinned ? ' is-pinned' : '') + '">' +
    photoPlaceholder(listing, false) +
    '<div class="card-body">' +
    '<p>' + badges + '</p>' +
    '<h3><a href="#/listing/' + encodeURIComponent(listing.id) + '">' + escapeHtml(listing.title) + '</a></h3>' +
    '<p class="price">' + escapeHtml(priceText) + '</p>' +
    '<p class="meta">' + escapeHtml(taxonomyCategoryOf(listing)) + (sub ? ' · ' + escapeHtml(sub) : '') + ' · ' + escapeHtml(placeLabel(listing)) + ' · Ref: ' + escapeHtml(listing.ref) + '</p>' +
    distHtml +
    '<p class="meta">' + escapeHtml(sellerTypeLabel(listing)) + ' seller' + (listing.verifiedSeller ? ' · Verified' : '') + '</p>' +
    '<p class="desc">' + escapeHtml(listing.description) + '</p>' +
    popularityLine(listing) +
    '<div class="card-actions">' + action +
    '<a class="btn btn-secondary btn-small" href="#/listing/' + encodeURIComponent(listing.id) + '">View details</a></div>' +
    '</div></article>';
}

function sortListings(list, sortKey, userLoc) {
  var key = sortKey || 'featured';
  var withDist = list.slice();
  function createdMs(l) {
    var t = l.createdAt ? Date.parse(l.createdAt) : NaN;
    return Number.isFinite(t) ? t : 0;
  }
  function featuredRank(l) {
    if (l.pinned) { return 0; }
    if (l.featured) { return 1; }
    return 2;
  }
  return withDist.sort(function (a, b) {
    if (key === 'priceAsc') { return (a.priceGhs - b.priceGhs) || (createdMs(b) - createdMs(a)); }
    if (key === 'priceDesc') { return (b.priceGhs - a.priceGhs) || (createdMs(b) - createdMs(a)); }
    if (key === 'newest') { return (createdMs(b) - createdMs(a)) || String(b.id).localeCompare(String(a.id)); }
    if (key === 'nearest') {
      var da = userLoc ? listingDistanceKm(a, userLoc) : null;
      var db = userLoc ? listingDistanceKm(b, userLoc) : null;
      if (da == null && db == null) { return 0; }
      if (da == null) { return 1; }
      if (db == null) { return -1; }
      return da - db;
    }
    if (key === 'mostViewed') { return effectiveCounts(b).viewCount - effectiveCounts(a).viewCount; }
    if (key === 'mostContacted') { return effectiveCounts(b).contactCount - effectiveCounts(a).contactCount; }
    if (key === 'mostPopular') { return effectiveCounts(b).score - effectiveCounts(a).score; }
    var ra = featuredRank(a), rb = featuredRank(b);
    if (ra !== rb) { return ra - rb; }
    return (createdMs(b) - createdMs(a)) || String(b.id).localeCompare(String(a.id));
  });
}

function updateNavCount() {
  if (typeof document === 'undefined') { return; }
  var el = document.getElementById('nav-count');
  if (el) {
    var count = activeUserListings().length;
    el.textContent = count > 0 ? count + ' / ' + FREE_LIMIT : '';
  }
  var unread = unreadDemoCount();
  ['nav-msg-count', 'bottom-msg-count'].forEach(function (id) {
    var badge = document.getElementById(id);
    if (badge) { badge.textContent = unread > 0 ? String(unread) : ''; }
  });
}

function updateBottomNav(route) {
  if (typeof document === 'undefined') { return; }
  var map = { '': 'home', 'search': 'search', 'publish': 'publish', 'messages': 'messages', 'dashboard': 'dashboard', 'my-listings': 'dashboard' };
  var key = map[route] || '';
  document.querySelectorAll('[data-bottom]').forEach(function (a) {
    if (a.getAttribute('data-bottom') === key) { a.classList.add('is-active'); }
    else { a.classList.remove('is-active'); }
  });
}

/* ------------------------------------------------------------------ */
/* Home / search                                                      */
/* ------------------------------------------------------------------ */

function matchesAttrFilter(listing, attrs) {
  if (!attrs) { return true; }
  var defs = attributesFor(taxonomyCategoryOf(listing));
  var defByKey = {};
  defs.forEach(function (d) { defByKey[d.key] = d; });
  var keys = Object.keys(attrs);
  for (var i = 0; i < keys.length; i++) {
    var rawKey = keys[i];
    var val = attrs[rawKey];
    if (val == null || String(val).trim() === '') { continue; }
    var isMin = rawKey.slice(-3) === 'Min';
    var isMax = rawKey.slice(-3) === 'Max';
    var baseKey = (isMin || isMax) ? rawKey.slice(0, -3) : rawKey;
    var listingVal = attrValue(listing, baseKey);
    if (listingVal === '' || listingVal == null) { return false; }
    if (isMin || isMax) {
      var num = Number(listingVal);
      var bound = Number(val);
      if (!Number.isFinite(num) || !Number.isFinite(bound)) { return false; }
      if (isMin && num < bound) { return false; }
      if (isMax && num > bound) { return false; }
      continue;
    }
    var def = defByKey[baseKey];
    if (def && def.type === 'number') {
      if (Number(listingVal) !== Number(val)) { return false; }
    } else if (def && def.type === 'select') {
      if (String(listingVal).toLowerCase() !== String(val).toLowerCase()) { return false; }
    } else {
      if (String(listingVal).toLowerCase().indexOf(String(val).toLowerCase()) === -1) { return false; }
    }
  }
  return true;
}

function filteredListings(filters, userLoc, nowMs) {
  filters = filters || {};
  var q = (filters.q || '').trim().toLowerCase();
  var now = typeof nowMs === 'number' ? nowMs : Date.now();
  var radius = filters.radiusKm == null || filters.radiusKm === '' ? null : Number(filters.radiusKm);
  var minPrice = filters.minPrice == null || filters.minPrice === '' ? null : Number(filters.minPrice);
  var maxPrice = filters.maxPrice == null || filters.maxPrice === '' ? null : Number(filters.maxPrice);
  var brandFilter = (filters.brand || '').trim().toLowerCase();
  var postedDays = filters.postedWithin == null || filters.postedWithin === '' ? null : Number(filters.postedWithin);
  if (filters.postedWithin === 'today') { postedDays = 1; }
  return allListings().filter(function (l) {
    if (l.status !== 'active') { return false; }
    if (filters.category && taxonomyCategoryOf(l) !== filters.category) { return false; }
    if (filters.subcategory && taxonomySubcategoryOf(l) !== filters.subcategory) { return false; }
    if (filters.region && l.region !== filters.region) { return false; }
    if (filters.city && l.city !== filters.city) { return false; }
    if (filters.neighbourhood && l.neighbourhood !== filters.neighbourhood) { return false; }
    if (minPrice != null && Number.isFinite(minPrice) && Number(l.priceGhs) < minPrice) { return false; }
    if (maxPrice != null && Number.isFinite(maxPrice) && Number(l.priceGhs) > maxPrice) { return false; }
    if (filters.condition && normalizeCondition(l.condition) !== normalizeCondition(filters.condition)) { return false; }
    if (brandFilter && String(attrValue(l, 'brand')).toLowerCase() !== brandFilter) { return false; }
    if (filters.sellerType && String(l.sellerType || 'private').toLowerCase() !== String(filters.sellerType).toLowerCase()) { return false; }
    if (filters.verifiedOnly && !l.verifiedSeller) { return false; }
    if (filters.featuredOnly && !l.featured) { return false; }
    if (postedDays != null && Number.isFinite(postedDays)) {
      var created = l.createdAt ? Date.parse(l.createdAt) : NaN;
      if (!Number.isFinite(created) || (now - created) > postedDays * 24 * 60 * 60 * 1000 || created > now) { return false; }
    }
    if (radius != null && Number.isFinite(radius) && userLoc) {
      var d = listingDistanceKm(l, userLoc);
      if (d == null || d > radius) { return false; }
    }
    if (!matchesAttrFilter(l, filters.attrs)) { return false; }
    if (q) {
      var hay = (l.title + ' ' + l.description + ' ' + taxonomyCategoryOf(l) + ' ' + taxonomySubcategoryOf(l) + ' ' +
        Object.keys(attributesOf(l)).map(function (k) { return attributesOf(l)[k]; }).join(' ') + ' ' +
        (l.neighbourhood || '') + ' ' + l.city + ' ' + l.region + ' ' + l.ref).toLowerCase();
      if (hay.indexOf(q) === -1) { return false; }
    }
    return true;
  });
}

/* Name the filter that blocks all results, by removing one filter
   at a time and seeing which removal restores results. */
function blockingFilterLabel(filters, userLoc, nowMs) {
  var keys = [
    ['verifiedOnly', 'verified sellers only'], ['featuredOnly', 'featured only'],
    ['radiusKm', 'distance / radius'], ['minPrice', 'minimum price'], ['maxPrice', 'maximum price'],
    ['condition', 'condition'], ['brand', 'brand'], ['subcategory', 'subcategory'],
    ['category', 'category'], ['neighbourhood', 'neighbourhood'], ['city', 'city'],
    ['region', 'region'], ['postedWithin', 'posted date'], ['sellerType', 'seller type'],
    ['q', 'search text']
  ];
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i][0];
    var active = key === 'radiusKm' ? (filters.radiusKm !== '' && filters.radiusKm != null)
      : key === 'q' ? !!filters.q
      : key === 'minPrice' || key === 'maxPrice' ? (filters[key] !== '' && filters[key] != null)
      : !!filters[key];
    if (!active) { continue; }
    var relaxed = {};
    Object.keys(filters).forEach(function (k) { relaxed[k] = filters[k]; });
    relaxed[key] = key === 'radiusKm' || key === 'minPrice' || key === 'maxPrice' ? '' : (key === 'q' ? '' : false);
    if (key === 'postedWithin') { relaxed[key] = ''; }
    if (filteredListings(relaxed, userLoc, nowMs).length > 0) { return keys[i][1]; }
  }
  if (filters.attrs && Object.keys(filters.attrs).length > 0) {
    var noAttrs = {};
    Object.keys(filters).forEach(function (k) { noAttrs[k] = filters[k]; });
    noAttrs.attrs = {};
    if (filteredListings(noAttrs, userLoc, nowMs).length > 0) { return 'attribute filters'; }
  }
  return null;
}

function parseHomeQuery() {
  var hash = (typeof window !== 'undefined' && window.location) ? (window.location.hash || '') : '';
  var queryString = '';
  if (hash.indexOf('#/?') === 0) { queryString = hash.slice(3); }
  else if (hash.indexOf('#?') === 0) { queryString = hash.slice(2); }
  var params = {};
  if (queryString) {
    var search = new URLSearchParams(queryString);
    search.forEach(function (value, key) { params[key] = value; });
  }
  var attrs = {};
  Object.keys(params).forEach(function (k) {
    if (k.indexOf('attr_') === 0) { attrs[k.slice(5)] = params[k]; }
  });
  return {
    q: params.q || '', category: params.category || '', subcategory: params.subcategory || '',
    minPrice: params.minPrice || '', maxPrice: params.maxPrice || '',
    condition: params.condition || '', brand: params.brand || '',
    region: params.region || '', city: params.city || '', neighbourhood: params.neighbourhood || '',
    sellerType: params.sellerType || '', verifiedOnly: params.verifiedOnly === '1' || params.verifiedOnly === 'true',
    featuredOnly: params.featuredOnly === '1' || params.featuredOnly === 'true',
    postedWithin: params.postedWithin || '', sort: params.sort || 'featured',
    radiusKm: params.radius || params.radiusKm || '', attrs: attrs
  };
}

function homeQueryString(filters) {
  var params = new URLSearchParams();
  function add(key, value) { if (value != null && value !== '' && value !== false) { params.set(key, String(value)); } }
  add('q', filters.q); add('category', filters.category); add('subcategory', filters.subcategory);
  add('minPrice', filters.minPrice); add('maxPrice', filters.maxPrice);
  add('condition', filters.condition); add('brand', filters.brand);
  add('region', filters.region); add('city', filters.city); add('neighbourhood', filters.neighbourhood);
  add('sellerType', filters.sellerType);
  if (filters.verifiedOnly) { params.set('verifiedOnly', '1'); }
  if (filters.featuredOnly) { params.set('featuredOnly', '1'); }
  add('postedWithin', filters.postedWithin); add('sort', filters.sort);
  add('radius', filters.radiusKm);
  Object.keys(filters.attrs || {}).forEach(function (k) { add('attr_' + k, filters.attrs[k]); });
  var s = params.toString();
  return s ? '#/?' + s : '#/';
}

function syncHomeUrl(filters) {
  if (typeof window === 'undefined' || !window.history || !window.history.replaceState) { return; }
  var url = homeQueryString(filters);
  try { window.history.replaceState(null, '', url); } catch (e) { /* hash-only update unavailable */ }
}

function renderHome(app) {
  var initial = parseHomeQuery();
  var state = {
    filters: initial,
    userLoc: savedUserLoc || null,
    geoMessage: savedGeoMessage || '',
    visible: PAGE_SIZE
  };

  function effectiveLoc() {
    if (state.userLoc) { return state.userLoc; }
    var f = state.filters;
    if (f.neighbourhood || f.city || f.region) {
      var c = placeCentroid(f.region, f.city, f.neighbourhood);
      if (c) { return { lat: c[0], lon: c[1], label: 'Selected area centre (approximate)', fallback: true }; }
    }
    return null;
  }

  app.innerHTML =
    '<section class="hero" aria-label="Find listings near you">' +
    '<h1>Find what you want near you</h1>' +
    '<p>Search listings in Greater Accra, Ashanti and beyond. Contact the seller directly on WhatsApp or by demo message, and meet in person to collect. No cart, no delivery, no direct payment for products on this site. Distances are approximate, from a neighbourhood or city centre — never a seller\'s precise address.</p>' +
    '<div class="hero-search">' +
    '<input id="hero-q" type="search" placeholder="Search a listing…" aria-label="Search listings">' +
    '<select id="hero-region" aria-label="Location"></select>' +
    '<a class="btn btn-secondary" href="#/search">Filters</a>' +
    '</div>' +
    '<div class="cat-chips" id="hero-cats" aria-label="Popular categories">' +
    CATEGORIES.map(function (c) { return '<button class="cat-chip" type="button" data-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>'; }).join('') +
    '</div>' +
    '<div class="hero-actions">' +
    '<button class="btn" type="button" id="hero-start">Browse listings</button>' +
    '<button class="btn btn-ghost" type="button" id="hero-signin">Sign in</button>' +
    '</div>' +
    '<p class="small" id="hero-auth-note" hidden>Sign-in is not connected yet. Auth (Supabase) is not set up, so there is no account to sign into from this page. Browsing, publishing in this browser, and demo messaging still work without an account.</p>' +
    '</section>' +
    '<p class="lead">Popularity counts views and WhatsApp contacts only, not sales. Every demo listing is labelled EXAMPLE and has no real seller contact.</p>' +
    '<button class="btn btn-secondary filters-toggle" type="button" id="filters-toggle" aria-expanded="false" aria-controls="filters-panel">Filters</button>' +
    '<div class="search-layout">' +
    '<aside class="filters-panel" id="filters-panel">' +
    '<form class="filters-form" id="filters" aria-label="Search and filter listings">' +
    '<div class="field"><label for="f-q">Search</label><input id="f-q" name="q" type="search" placeholder="Phone, sofa, car, apartment…"></div>' +
    '<div class="field"><label for="f-category">Category</label><select id="f-category"></select></div>' +
    '<div class="field"><label for="f-subcategory">Subcategory</label><select id="f-subcategory"></select></div>' +
    '<div class="field"><label for="f-region">Region</label><select id="f-region"></select></div>' +
    '<div class="field"><label for="f-city">City</label><select id="f-city"></select></div>' +
    '<div class="field"><label for="f-neighbourhood">Neighbourhood</label><select id="f-neighbourhood"></select></div>' +
    '<div class="form-row"><div class="field"><label for="f-min-price">Min price (GHS)</label><input id="f-min-price" type="number" min="0" inputmode="decimal"></div>' +
    '<div class="field"><label for="f-max-price">Max price (GHS)</label><input id="f-max-price" type="number" min="0" inputmode="decimal"></div></div>' +
    '<div class="field"><label for="f-condition">Condition</label><select id="f-condition"></select></div>' +
    '<div class="field"><label for="f-brand">Brand / make</label><input id="f-brand" type="text" placeholder="Any brand, when the listing has one"><span class="hint">Filters listings that carry a brand / make attribute.</span></div>' +
    '<div id="attr-filters"></div>' +
    '<div class="field"><label for="f-seller-type">Seller type</label><select id="f-seller-type"><option value="">Any seller type</option><option value="private">Private</option><option value="business">Business</option></select></div>' +
    '<div class="field check-row"><input id="f-verified-only" type="checkbox"><label for="f-verified-only">Verified sellers only</label></div>' +
    '<div class="field check-row"><input id="f-featured-only" type="checkbox"><label for="f-featured-only">Featured only</label></div>' +
    '<div class="field"><label for="f-posted-within">Posted within</label><select id="f-posted-within"></select></div>' +
    '<div class="field"><label for="f-sort">Sort by</label><select id="f-sort"></select></div>' +
    '<div class="field"><label for="f-radius">Distance</label><select id="f-radius"></select></div>' +
    '<div class="field"><button class="btn btn-secondary" type="button" id="f-near-me">Near me — use my location</button><span class="hint">Uses your device location only if you allow it. Distances stay approximate, from a neighbourhood centre.</span></div>' +
    '<div class="field"><button class="btn btn-secondary" type="button" id="f-clear">Clear all filters</button></div>' +
    '</form>' +
    '</aside>' +
    '<div class="results-col">' +
    '<p class="small" id="geo-status" aria-live="polite"></p>' +
    '<div id="active-chips" class="chips" aria-label="Active filters"></div>' +
    '<div id="results" aria-live="polite"></div>' +
    '<div id="load-more-wrap"><button class="btn btn-secondary" type="button" id="load-more">Load more</button></div>' +
    '</div></div>' +
    '<p class="small">Pinned and featured listings appear first by default. Every demo listing is labelled EXAMPLE and has no real seller contact. Popularity is views + WhatsApp contacts — not sales, this site has no checkout.</p>' +
    '<div class="panel"><h2>Sell something?</h2><p>Publish up to ' + FREE_LIMIT + ' active listings free. Listings you create are stored in this browser only.</p>' +
    '<p><a class="btn" href="#/publish">Publish an ad</a> <a class="btn btn-secondary" href="#/how-it-works">How it works</a></p></div>';

  var form = document.getElementById('filters');
  var results = document.getElementById('results');
  var chipsEl = document.getElementById('active-chips');
  var geoStatusEl = document.getElementById('geo-status');
  var loadMoreBtn = document.getElementById('load-more');
  var loadMoreWrap = document.getElementById('load-more-wrap');
  var panel = document.getElementById('filters-panel');
  var categorySel = document.getElementById('f-category');
  var subSel = document.getElementById('f-subcategory');
  var regionSel = document.getElementById('f-region');
  var citySel = document.getElementById('f-city');
  var neighSel = document.getElementById('f-neighbourhood');
  var attrContainer = document.getElementById('attr-filters');

  function rebuildGeo() {
    regionSel.innerHTML = regionOptions(state.filters.region);
    citySel.innerHTML = cityOptions(state.filters.region, state.filters.city);
    neighSel.innerHTML = neighbourhoodOptions(state.filters.region, state.filters.city, state.filters.neighbourhood);
  }

  function rebuildSubAndAttrs() {
    categorySel.innerHTML = categoryOptions(state.filters.category, true);
    subSel.innerHTML = subcategoryOptions(state.filters.category, state.filters.subcategory, true);
    attrContainer.innerHTML = attrFilterFields(state.filters.category, state.filters.attrs);
  }

  function syncFormFromState() {
    document.getElementById('f-q').value = state.filters.q || '';
    rebuildSubAndAttrs();
    rebuildGeo();
    document.getElementById('f-min-price').value = state.filters.minPrice || '';
    document.getElementById('f-max-price').value = state.filters.maxPrice || '';
    document.getElementById('f-condition').innerHTML = '<option value="">Any condition</option>' + CONDITIONS.map(function (c) {
      return '<option value="' + escapeHtml(c) + '"' + (state.filters.condition === c ? ' selected' : '') + '>' + escapeHtml(c) + '</option>';
    }).join('');
    document.getElementById('f-brand').value = state.filters.brand || '';
    document.getElementById('f-seller-type').value = state.filters.sellerType || '';
    document.getElementById('f-verified-only').checked = !!state.filters.verifiedOnly;
    document.getElementById('f-featured-only').checked = !!state.filters.featuredOnly;
    document.getElementById('f-posted-within').innerHTML = selectOptions(POSTED_WITHIN_OPTIONS, state.filters.postedWithin, null);
    document.getElementById('f-sort').innerHTML = selectOptions(SORT_OPTIONS, state.filters.sort, null);
    document.getElementById('f-radius').innerHTML = selectOptions(RADIUS_OPTIONS, state.filters.radiusKm, null);
  }

  function readFormIntoState() {
    state.filters.q = document.getElementById('f-q').value;
    state.filters.category = categorySel.value;
    state.filters.subcategory = subSel.value;
    state.filters.region = regionSel.value;
    state.filters.city = citySel.value;
    state.filters.neighbourhood = neighSel.value;
    state.filters.minPrice = document.getElementById('f-min-price').value;
    state.filters.maxPrice = document.getElementById('f-max-price').value;
    state.filters.condition = document.getElementById('f-condition').value;
    state.filters.brand = document.getElementById('f-brand').value;
    state.filters.attrs = readAttrInputs(attrContainer);
    state.filters.sellerType = document.getElementById('f-seller-type').value;
    state.filters.verifiedOnly = document.getElementById('f-verified-only').checked;
    state.filters.featuredOnly = document.getElementById('f-featured-only').checked;
    state.filters.postedWithin = document.getElementById('f-posted-within').value;
    state.filters.sort = document.getElementById('f-sort').value;
    state.filters.radiusKm = document.getElementById('f-radius').value;
  }

  function chipList() {
    var f = state.filters;
    var chips = [];
    function add(key, label) { chips.push({ key: key, label: label }); }
    if (f.q) { add('q', 'Search: ' + f.q); }
    if (f.category) { add('category', 'Category: ' + f.category); }
    if (f.subcategory) { add('subcategory', 'Subcategory: ' + f.subcategory); }
    if (f.region) { add('region', 'Region: ' + f.region); }
    if (f.city) { add('city', 'City: ' + f.city); }
    if (f.neighbourhood) { add('neighbourhood', 'Neighbourhood: ' + f.neighbourhood); }
    if (f.minPrice !== '') { add('minPrice', 'Min ' + formatGHS(f.minPrice)); }
    if (f.maxPrice !== '') { add('maxPrice', 'Max ' + formatGHS(f.maxPrice)); }
    if (f.condition) { add('condition', 'Condition: ' + f.condition); }
    if (f.brand) { add('brand', 'Brand: ' + f.brand); }
    Object.keys(f.attrs || {}).forEach(function (k) { add('attr:' + k, k + ': ' + f.attrs[k]); });
    if (f.sellerType) { add('sellerType', 'Seller: ' + f.sellerType); }
    if (f.verifiedOnly) { add('verifiedOnly', 'Verified sellers only'); }
    if (f.featuredOnly) { add('featuredOnly', 'Featured only'); }
    if (f.postedWithin) { add('postedWithin', 'Posted: ' + f.postedWithin); }
    if (f.radiusKm) { add('radiusKm', 'Within ' + f.radiusKm + ' km'); }
    return chips;
  }

  function drawChips() {
    var chips = chipList();
    if (chips.length === 0) {
      chipsEl.innerHTML = '';
      return;
    }
    chipsEl.innerHTML = chips.map(function (c) {
      return '<button class="chip" type="button" data-chip="' + escapeHtml(c.key) + '" title="Remove this filter">× ' + escapeHtml(c.label) + '</button>';
    }).join('') + '<button class="chip chip-clear" type="button" data-chip="__clear">Clear all</button>';
  }

  function drawResults() {
    var loc = effectiveLoc();
    var list = sortListings(filteredListings(state.filters, loc), state.filters.sort, loc);
    var total = list.length;
    var shown = list.slice(0, state.visible);
    drawChips();
    if (state.geoMessage) {
      geoStatusEl.textContent = state.geoMessage;
    } else if (state.userLoc) {
      geoStatusEl.textContent = 'Using your location (approximate). Distances are from neighbourhood centres.';
    } else if (loc && loc.fallback) {
      geoStatusEl.textContent = 'Distances are approximate, from the selected area centre (neighbourhood centre when known). Use “Near me” for distances from your location.';
    } else {
      geoStatusEl.textContent = 'Choose a neighbourhood, or use “Near me”, to see approximate distances and sort by nearest.';
    }
    if (state.filters.sort === 'nearest' && !loc) {
      geoStatusEl.textContent = 'Nearest sorting needs a location: use “Near me” (with permission) or choose a region, city or neighbourhood to fall back to its centre.';
    }
    if (total === 0) {
      var blocker = blockingFilterLabel(state.filters, loc);
      var extra = blocker ? ' The filter that blocks all results appears to be: ' + blocker + '. Try removing it.' : '';
      var verifiedNote = state.filters.verifiedOnly ? ' No verified sellers yet — no example listing carries a Verified badge.' : '';
      results.innerHTML = '<p class="notice notice-info">No listings match those filters.' + escapeHtml(extra) + escapeHtml(verifiedNote) + ' Try clearing a filter, or <a href="#/publish">publish an ad</a>.</p>';
    } else {
      results.innerHTML = '<p class="small">Showing ' + shown.length + ' of ' + total + ' listing' + (total === 1 ? '' : 's') + '.</p><div class="grid">' +
        shown.map(function (l) { return listingCard(l, loc); }).join('') + '</div>';
    }
    loadMoreWrap.style.display = total > state.visible ? '' : 'none';
  }

  function applyAndDraw(resetVisible) {
    if (resetVisible) { state.visible = PAGE_SIZE; }
    readFormIntoState();
    syncHomeUrl(state.filters);
    drawResults();
  }

  form.addEventListener('input', function () { applyAndDraw(true); });
  form.addEventListener('change', function () { applyAndDraw(true); });
  form.addEventListener('submit', function (e) { e.preventDefault(); applyAndDraw(true); });

  categorySel.addEventListener('change', function () {
    state.filters.subcategory = '';
    state.filters.attrs = {};
    rebuildSubAndAttrs();
    applyAndDraw(true);
  });
  regionSel.addEventListener('change', function () {
    state.filters.city = ''; state.filters.neighbourhood = '';
    rebuildGeo();
    applyAndDraw(true);
  });
  citySel.addEventListener('change', function () {
    state.filters.neighbourhood = '';
    rebuildGeo();
    applyAndDraw(true);
  });

  chipsEl.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-chip]') : null;
    if (!btn) { return; }
    var key = btn.getAttribute('data-chip');
    if (key === '__clear') {
      clearAll();
      return;
    }
    if (key.indexOf('attr:') === 0) {
      delete state.filters.attrs[key.slice(5)];
    } else if (key === 'verifiedOnly' || key === 'featuredOnly') {
      state.filters[key] = false;
    } else if (key === 'q' || key === 'category' || key === 'subcategory' || key === 'region' || key === 'city' || key === 'neighbourhood' || key === 'minPrice' || key === 'maxPrice' || key === 'condition' || key === 'brand' || key === 'sellerType' || key === 'postedWithin' || key === 'radiusKm') {
      state.filters[key] = '';
      if (key === 'category') { state.filters.subcategory = ''; state.filters.attrs = {}; }
      if (key === 'region') { state.filters.city = ''; state.filters.neighbourhood = ''; }
      if (key === 'city') { state.filters.neighbourhood = ''; }
    }
    state.visible = PAGE_SIZE;
    syncFormFromState();
    syncHomeUrl(state.filters);
    drawResults();
  });

  function clearAll() {
    state.filters = { q: '', category: '', subcategory: '', minPrice: '', maxPrice: '', condition: '', brand: '', region: '', city: '', neighbourhood: '', sellerType: '', verifiedOnly: false, featuredOnly: false, postedWithin: '', sort: 'featured', radiusKm: '', attrs: {} };
    state.visible = PAGE_SIZE;
    syncFormFromState();
    syncHomeUrl(state.filters);
    drawResults();
    document.getElementById('f-q').focus();
  }

  document.getElementById('f-clear').addEventListener('click', clearAll);

  loadMoreBtn.addEventListener('click', function () {
    state.visible += PAGE_SIZE;
    drawResults();
  });

  document.getElementById('filters-toggle').addEventListener('click', function () {
    var open = panel.classList.toggle('is-open');
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.getElementById('f-near-me').addEventListener('click', function () {
    if (!navigator.geolocation) {
      state.geoMessage = 'Geolocation is not available in this browser. Distances fall back to the selected neighbourhood centre, if one is chosen.';
      savedGeoMessage = state.geoMessage;
      drawResults();
      return;
    }
    state.geoMessage = 'Waiting for location permission…';
    drawResults();
    navigator.geolocation.getCurrentPosition(function (pos) {
      state.userLoc = { lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location (approximate)' };
      savedUserLoc = state.userLoc;
      state.geoMessage = 'Using your location (approximate). Distances are from neighbourhood centres.';
      savedGeoMessage = state.geoMessage;
      drawResults();
    }, function (err) {
      var reason = 'Location unavailable.';
      if (err && err.code === 1) { reason = 'Location permission was denied. Distances fall back to the selected neighbourhood centre, if one is chosen.'; }
      else if (err && err.code === 2) { reason = 'Location is unavailable on this device. Distances fall back to the selected neighbourhood centre, if one is chosen.'; }
      else if (err && err.code === 3) { reason = 'Location request timed out. Distances fall back to the selected neighbourhood centre, if one is chosen.'; }
      state.geoMessage = reason;
      savedGeoMessage = reason;
      drawResults();
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  });

  var heroQ = document.getElementById('hero-q');
  var heroRegion = document.getElementById('hero-region');
  var heroCats = document.getElementById('hero-cats');
  if (heroQ) {
    heroQ.value = state.filters.q || '';
    heroQ.addEventListener('input', function () {
      document.getElementById('f-q').value = heroQ.value;
      applyAndDraw(true);
    });
  }
  if (heroRegion) {
    heroRegion.innerHTML = '<option value="">All Ghana</option>' + Object.keys(GEO).map(function (r) {
      return '<option value="' + escapeHtml(r) + '"' + (state.filters.region === r ? ' selected' : '') + '>' + escapeHtml(r) + '</option>';
    }).join('');
    heroRegion.addEventListener('change', function () {
      regionSel.value = heroRegion.value;
      state.filters.city = ''; state.filters.neighbourhood = '';
      rebuildGeo();
      applyAndDraw(true);
    });
  }
  if (heroCats) {
    heroCats.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-cat]') : null;
      if (!btn) { return; }
      categorySel.value = btn.getAttribute('data-cat');
      state.filters.subcategory = ''; state.filters.attrs = {};
      rebuildSubAndAttrs();
      applyAndDraw(true);
      document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  var heroStart = document.getElementById('hero-start');
  if (heroStart) { heroStart.addEventListener('click', function () { document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' }); }); }
  var heroSignin = document.getElementById('hero-signin');
  if (heroSignin) { heroSignin.addEventListener('click', function () { document.getElementById('hero-auth-note').hidden = false; }); }

  syncFormFromState();
  drawResults();
}

/* ------------------------------------------------------------------ */
/* Listing detail                                                     */
/* ------------------------------------------------------------------ */

function renderDetail(app, id) {
  var listing = findListing(id);
  if (!listing) {
    app.innerHTML = '<h1>Listing not found</h1><p>This listing does not exist in the demo data or in this browser.</p><p><a class="btn btn-secondary" href="#/">Back to search</a></p>';
    return;
  }
  var priceText = formatGHS(listing.priceGhs) + (listing.priceNote ? ' ' + escapeHtml(listing.priceNote) : '');
  recordView(listing.id);
  var counts = effectiveCounts(listing);
  var userLoc = savedUserLoc || null;
  var dist = userLoc ? listingDistanceKm(listing, userLoc) : null;
  var distHtml = dist == null ? '' : '<dt>Distance</dt><dd class="distance">≈ ' + Math.round(dist) + ' km (approximate, from neighbourhood centre)</dd>';
  var badges = '';
  if (listing.featured || listing.pinned) { badges += '<span class="badge badge-featured">Sponsored</span> '; }
  if (listing.featured) { badges += '<span class="badge badge-featured">Featured</span> '; }
  if (listing.verifiedSeller) { badges += '<span class="badge badge-verified">Verified seller</span> '; }
  if (isPopular(listing)) { badges += '<span class="badge badge-popular">Popular</span> '; }
  var exampleNote = listing.isDemo
    ? '<p class="example-label">' + escapeHtml(listing.exampleLabel) + ' — no real seller, no phone number, no contact. Shown only to demonstrate layout, filters and categories.</p>'
    : '<p class="notice notice-info">Your listing, stored in this browser only. Edit it from <a href="#/my-listings">My listings</a>.</p>';
  var photoNote = listing.photoUrl
    ? '<p class="small">Seller photo link (as entered, shown as text only, no image is loaded): ' + escapeHtml(listing.photoUrl) + '</p>'
    : '';
  app.innerHTML =
    '<p><a href="#/">&larr; Back to search</a></p>' +
    '<h1>' + escapeHtml(listing.title) + '</h1>' +
    (badges ? '<p>' + badges + '</p>' : '') +
    exampleNote +
    '<div class="detail"><div>' + photoPlaceholder(listing, true) + '<p class="small">Photo 1 of 1 — No photo — illustration only. No image is loaded.</p>' + photoNote + specChipsHtml(listing) + '</div>' +
    '<div><p class="price">' + escapeHtml(priceText) + '</p>' +
    '<dl>' +
    '<dt>Reference</dt><dd>' + escapeHtml(listing.ref) + '</dd>' +
    '<dt>Category</dt><dd>' + escapeHtml(taxonomyCategoryOf(listing)) + '</dd>' +
    '<dt>Subcategory</dt><dd>' + escapeHtml(taxonomySubcategoryOf(listing)) + '</dd>' +
    attrRowsHtml(listing) +
    '<dt>Condition</dt><dd>' + escapeHtml(normalizeCondition(listing.condition)) + '</dd>' +
    '<dt>Location</dt><dd>' + escapeHtml(placeLabel(listing)) + ' (approximate centre only — no precise seller address)</dd>' +
    distHtml +
    '<dt>Seller</dt><dd>' + escapeHtml(listing.sellerName) + ' (' + escapeHtml(sellerTypeLabel(listing)) + ' seller)' + (listing.isDemo ? ' (example seller — not a real person)' : '') + (listing.verifiedSeller ? ' · Verified seller — “verified” means the seller passed a manual check; it does not guarantee this item.' : ' · Not verified') + '</dd>' +
    '<dt>Status</dt><dd>' + (listing.status === 'sold' ? 'Sold' : 'Active') + (listing.pinned ? ' · Pinned' : '') + (listing.featured ? ' · Featured' : '') + '</dd>' +
    '<dt>Popularity</dt><dd>' + counts.viewCount + ' views · ' + counts.contactCount + ' WhatsApp contacts · Score ' + counts.score + (listing.isDemo ? ' (demo counts, not real sales)' : '') + ' — Most popular (views + WhatsApp contacts — not sales, this site has no checkout).</dd>' +
    '</dl>' +
    '<p>' + escapeHtml(listing.description) + '</p>' +
    whatsappButton(listing) +
    '<div class="card-actions">' + messageButton(listing) +
    '<a class="btn btn-secondary" href="#/seller/' + encodeURIComponent(listing.sellerName) + '">View seller profile</a></div>' +
    '<div class="notice notice-warn"><strong>Stay safe:</strong> meet in a public place, check the item in person, and pay only when you collect it. Never send money in advance. Never share codes, ID photos or bank details.</div>' +
    '</div></div>';
}

/* ------------------------------------------------------------------ */
/* Publish                                                            */
/* ------------------------------------------------------------------ */

function bindGeoSelects(regionSel, citySel, neighSel, region, city, neighbourhood) {
  regionSel.innerHTML = '<option value="">Choose a region</option>' + regionOptions(region).replace('<option value="">All regions</option>', '');
  citySel.innerHTML = '<option value="">Choose a city</option>';
  neighSel.innerHTML = '<option value="">Choose a neighbourhood</option>';
  function refreshCities() {
    var r = regionSel.value;
    citySel.innerHTML = '<option value="">Choose a city</option>' + cityOptions(r, city).replace('<option value="">All cities</option>', '');
    refreshNeigh();
  }
  function refreshNeigh() {
    var list = (GEO[regionSel.value] && GEO[regionSel.value][citySel.value]) || null;
    if (list && list.length === 0) {
      neighSel.innerHTML = '<option value="">No neighbourhood — city only</option>';
      neighSel.removeAttribute('required');
    } else {
      neighSel.innerHTML = '<option value="">Choose a neighbourhood</option>' + neighbourhoodOptions(regionSel.value, citySel.value, neighbourhood).replace('<option value="">All neighbourhoods</option>', '');
    }
  }
  regionSel.addEventListener('change', function () { city = ''; neighbourhood = ''; refreshCities(); });
  citySel.addEventListener('change', function () { neighbourhood = ''; refreshNeigh(); });
  if (region) { refreshCities(); }
}

function renderPublish(app) {
  var activeCount = activeUserListings().length;
  var atLimit = activeCount >= FREE_LIMIT;
  app.innerHTML =
    '<h1>Publish an ad</h1>' +
    '<p class="lead">Free tier: up to ' + FREE_LIMIT + ' active listings per seller account. Listings are stored in this browser only for this demo.</p>' +
    '<p><strong>Your listings: ' + activeCount + ' / ' + FREE_LIMIT + ' active.</strong> ' +
    (atLimit ? 'You have reached the free limit.' : (FREE_LIMIT - activeCount) + ' free slot' + ((FREE_LIMIT - activeCount) === 1 ? '' : 's') + ' left.') + '</p>' +
    (atLimit
      ? '<div class="notice notice-danger" role="alert"><strong>Free limit reached.</strong> You already have ' + FREE_LIMIT + ' active listings. To publish a new one, first mark one as sold or delete one in <a href="#/my-listings">My listings</a>. The 6th listing is blocked until a slot is free.</div>'
      : '<div class="notice notice-info">Add your own WhatsApp number if you want buyers to contact you on WhatsApp. Without a number, your listing can still be published, but its WhatsApp button stays disabled. No number is invented for you.</div>') +
    '<form class="stack" id="publish-form" novalidate>' +
    '<div class="field"><label for="p-title">Title *</label><input id="p-title" required maxlength="90" placeholder="What are you selling or offering?"></div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="p-price">Price (GHS) *</label><input id="p-price" type="number" min="0" step="0.01" inputmode="decimal" required placeholder="For example, a whole number in GHS"><span class="hint">Enter the price in Ghana cedis. For a service, enter a starting price and say so in the description.</span></div>' +
    '<div class="field"><label for="p-price-note">Price note (optional)</label><input id="p-price-note" maxlength="30" placeholder="For example: per month"></div>' +
    '</div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="p-category">Category *</label><select id="p-category" required>' + categoryOptions('', false) + '</select></div>' +
    '<div class="field"><label for="p-subcategory">Subcategory *</label><select id="p-subcategory" required><option value="">Choose a category first</option></select></div>' +
    '</div>' +
    '<div id="p-attr-fields"></div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="p-condition">Condition *</label><select id="p-condition" required>' + conditionOptions('') + '</select></div>' +
    '<div class="field"><label for="p-seller-type">Seller type *</label><select id="p-seller-type" required><option value="private">Private</option><option value="business">Business</option></select></div>' +
    '</div>' +
    '<p class="small">The free limit of ' + FREE_LIMIT + ' active listings is also enforced by a database trigger (SQL) when the backend is connected — the 6th active listing is refused by the database itself, not only by this page.</p>' +
    '<div class="form-row">' +
    '<div class="field"><label for="p-region">Region *</label><select id="p-region" required></select></div>' +
    '<div class="field"><label for="p-city">City *</label><select id="p-city" required></select></div>' +
    '</div>' +
    '<div class="field"><label for="p-neighbourhood">Neighbourhood *</label><select id="p-neighbourhood" required></select><span class="hint">Some cities have no neighbourhood level recorded — in that case, leave the city-only choice selected.</span></div>' +
    '<div class="field"><label for="p-description">Description *</label><textarea id="p-description" required maxlength="1000" placeholder="Describe the item or service honestly: condition, what is included, and how pickup works."></textarea></div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="p-seller">Seller display name *</label><input id="p-seller" required maxlength="60" placeholder="The name buyers will see"></div>' +
    '<div class="field"><label for="p-phone">WhatsApp number <span class="hint">(optional — required to enable WhatsApp contact)</span></label><input id="p-phone" type="tel" inputmode="tel" placeholder="Digits only, for example a Ghana mobile number"><span class="hint">Digits, spaces, + and dashes only. A leading 0 is converted to the Ghana country code for the WhatsApp link.</span></div>' +
    '</div>' +
    '<div class="field"><label for="p-photo">Photo URL (optional, no upload)</label><input id="p-photo" type="url" placeholder="Link to a photo you already host elsewhere"><span class="hint">No photo is uploaded here. The link is stored as text only and no image is loaded from it.</span></div>' +
    '<p class="error" id="p-error" role="alert" hidden></p>' +
    '<div><button class="btn" type="submit"' + (atLimit ? ' disabled' : '') + '>Publish listing</button> <a class="btn btn-secondary" href="#/my-listings">My listings</a></div>' +
    '<p class="small">By publishing you confirm the listing is yours to sell, the description is honest, and pickup is hand to hand. No product payment is taken on this site.</p>' +
    '</form>' +
    '<div id="publish-result"></div>';

  var regionSel = document.getElementById('p-region');
  var citySel = document.getElementById('p-city');
  var neighSel = document.getElementById('p-neighbourhood');
  bindGeoSelects(regionSel, citySel, neighSel, '', '', '');
  var categorySel = document.getElementById('p-category');
  var subSel = document.getElementById('p-subcategory');
  var attrFieldsEl = document.getElementById('p-attr-fields');
  function rebuildPublishAttrs() {
    subSel.innerHTML = subcategoryOptions(categorySel.value, '', false);
    attrFieldsEl.innerHTML = attrPublishFields(categorySel.value, {});
  }
  categorySel.addEventListener('change', rebuildPublishAttrs);
  rebuildPublishAttrs();

  var form = document.getElementById('publish-form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var errorEl = document.getElementById('p-error');
    function fail(msg) { errorEl.textContent = msg; errorEl.hidden = false; errorEl.focus(); }
    errorEl.hidden = true;
    if (activeUserListings().length >= FREE_LIMIT) {
      fail('Free limit reached: you already have ' + FREE_LIMIT + ' active listings. Mark one as sold or delete one in My listings before publishing another.');
      return;
    }
    var title = document.getElementById('p-title').value.trim();
    var priceRaw = document.getElementById('p-price').value.trim();
    var price = Number(priceRaw);
    var category = categorySel.value;
    var subcategory = subSel.value;
    var condition = document.getElementById('p-condition').value;
    var sellerType = document.getElementById('p-seller-type').value || 'private';
    var region = regionSel.value, city = citySel.value, neighbourhood = neighSel.value;
    var neighbourhoodRequired = !!(GEO[region] && GEO[region][city] && GEO[region][city].length > 0);
    var description = document.getElementById('p-description').value.trim();
    var seller = document.getElementById('p-seller').value.trim();
    var phoneRaw = document.getElementById('p-phone').value.trim();
    var photoUrl = document.getElementById('p-photo').value.trim();
    var attrs = readAttrInputs(attrFieldsEl);
    Object.keys(attrs).forEach(function (k) {
      var defs = attributesFor(category);
      var def = null;
      defs.forEach(function (d) { if (d.key === k) { def = d; } });
      if (def && def.type === 'number') { attrs[k] = Number(attrs[k]); }
    });
    if (attrs.year != null && (attrs.year < 1990 || attrs.year > 2027)) { fail('Year must be between 1990 and 2027.'); return; }
    if (!title) { fail('Please add a title.'); return; }
    if (!priceRaw || !Number.isFinite(price) || price < 0) { fail('Please add a valid price in GHS (0 or more).'); return; }
    if (!category || !subcategory || !condition || !region || !city || (neighbourhoodRequired && !neighbourhood)) { fail('Please choose a category, subcategory, condition, region, city' + (neighbourhoodRequired ? ' and neighbourhood.' : '.')); return; }
    if (!description) { fail('Please add a description.'); return; }
    if (!seller) { fail('Please add a seller display name.'); return; }
    var phoneDigits = null;
    if (phoneRaw) {
      phoneDigits = digitsFromPhone(phoneRaw);
      if (!phoneDigits) { fail('That WhatsApp number does not look valid. Use digits only (spaces, + and dashes are allowed). Leave it empty if you do not want WhatsApp contact.'); return; }
    }
    var existing = loadUserListings().concat(DEMO_LISTINGS);
    var refs = existing.map(function (l) { return l.ref; });
    var listing = {
      id: 'mine-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
      ref: generateReference(refs),
      title: title, priceGhs: price,
      priceNote: document.getElementById('p-price-note').value.trim(),
      category: category, subcategory: subcategory, attrs: attrs, condition: condition,
      region: region, city: city, neighbourhood: neighbourhood,
      description: description, sellerName: seller, sellerType: sellerType, verifiedSeller: false,
      phone: phoneDigits, pinned: false, featured: false, status: 'active', isDemo: false,
      exampleLabel: '', photoUrl: photoUrl, viewCount: 0, contactCount: 0, createdAt: new Date().toISOString()
    };
    var mine = loadUserListings();
    mine.push(listing);
    saveUserListings(mine);
    updateNavCount();
    var waUrl = listing.phone ? buildWhatsAppUrl(listing.phone, listing) : null;
    var result = document.getElementById('publish-result');
    result.innerHTML =
      '<div class="notice notice-success"><h2 class="success-title">Listing published (this browser only)</h2>' +
      '<p><strong>' + escapeHtml(listing.title) + '</strong> · ' + escapeHtml(formatGHS(listing.priceGhs)) + ' · Ref: <strong>' + escapeHtml(listing.ref) + '</strong> · ' + escapeHtml(placeLabel(listing)) + '</p>' +
      (waUrl
        ? '<p>WhatsApp preview — this is the link buyers will use:</p><p><a class="btn" href="' + escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer">Preview WhatsApp message</a></p><p class="small">The link opens WhatsApp with a pre-filled message containing the title, price, reference and neighbourhood.</p>'
        : '<p>No WhatsApp number was added, so this listing has no working WhatsApp link. Delete it and publish again with a number if you want WhatsApp contact.</p>') +
      '<p><a class="btn btn-secondary" href="#/listing/' + encodeURIComponent(listing.id) + '">View listing</a> <a class="btn btn-secondary" href="#/my-listings">My listings (' + activeUserListings().length + ' / ' + FREE_LIMIT + ')</a></p></div>';
    form.reset();
    citySel.innerHTML = '<option value="">Choose a city</option>';
    neighSel.innerHTML = '<option value="">Choose a neighbourhood</option>';
    subSel.innerHTML = '<option value="">Choose a category first</option>';
    attrFieldsEl.innerHTML = '';
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (activeUserListings().length >= FREE_LIMIT) {
      renderPublish(app);
      var again = document.getElementById('publish-result');
      if (again) { again.innerHTML = result.innerHTML; }
    }
  });
}

/* ------------------------------------------------------------------ */
/* My listings (seller dashboard, demo / local only)                  */
/* ------------------------------------------------------------------ */

function renderMyListings(app) {
  var mine = loadUserListings();
  var activeCount = mine.filter(function (l) { return l.status === 'active'; }).length;
  var rows = mine.length === 0
    ? '<p class="notice notice-info">You have no listings in this browser yet. <a href="#/publish">Publish your first ad</a> — up to ' + FREE_LIMIT + ' active listings free.</p>'
    : '<div class="grid">' + sortListings(mine).map(function (l) {
      var url = l.phone ? buildWhatsAppUrl(l.phone, l) : null;
      return '<article class="card' + (l.pinned ? ' is-pinned' : '') + '">' + photoPlaceholder(l, false) +
        '<div class="card-body"><p><span class="badge badge-mine">Your listing — this browser only</span> ' +
        (l.pinned ? '<span class="badge badge-pinned">Pinned (demo, local only)</span> ' : '') +
        (l.status === 'sold' ? '<span class="badge badge-sold">Sold</span>' : '') + '</p>' +
        '<h3><a href="#/listing/' + encodeURIComponent(l.id) + '">' + escapeHtml(l.title) + '</a></h3>' +
        '<p class="price">' + escapeHtml(formatGHS(l.priceGhs)) + '</p>' +
        '<p class="meta">' + escapeHtml(placeLabel(l)) + ' · Ref: ' + escapeHtml(l.ref) + ' · ' + escapeHtml(taxonomyCategoryOf(l)) + (taxonomySubcategoryOf(l) ? ' · ' + escapeHtml(taxonomySubcategoryOf(l)) : '') + '</p>' +
        (url ? '<p class="small"><a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Preview WhatsApp link</a></p>' : '<p class="small">No WhatsApp number added — WhatsApp contact is disabled for this listing.</p>') +
        '<div class="card-actions">' +
        '<button class="btn btn-secondary btn-small" type="button" data-action="' + (l.status === 'sold' ? 'unsell' : 'sold') + '" data-id="' + escapeHtml(l.id) + '">' + (l.status === 'sold' ? 'Mark available again' : 'Mark sold') + '</button>' +
        '<button class="btn btn-secondary btn-small" type="button" data-action="pin" data-id="' + escapeHtml(l.id) + '">' + (l.pinned ? 'Remove demo pin' : 'Pin (demo, local only)') + '</button>' +
        '<button class="btn btn-danger btn-small" type="button" data-action="delete" data-id="' + escapeHtml(l.id) + '">Delete</button>' +
        '</div></div></article>';
    }).join('') + '</div>';

  app.innerHTML =
    '<h1>My listings</h1>' +
    '<p class="lead">Demo dashboard. Everything here is stored in this browser only and is not shared with any other device or seller.</p>' +
    '<p><strong>Active listings: ' + activeCount + ' / ' + FREE_LIMIT + '.</strong> ' +
    (activeCount >= FREE_LIMIT ? 'Free limit reached — mark one as sold or delete one before publishing another.' : 'You can publish ' + (FREE_LIMIT - activeCount) + ' more active listing' + ((FREE_LIMIT - activeCount) === 1 ? '' : 's') + ' free.') + '</p>' +
    '<p><a class="btn" href="#/publish">Publish an ad</a></p>' +
    '<div id="mine-list">' + rows + '</div>';

  document.getElementById('mine-list').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) { return; }
    var list = loadUserListings();
    var id = btn.getAttribute('data-id');
    var action = btn.getAttribute('data-action');
    if (action === 'delete') {
      list = list.filter(function (l) { return l.id !== id; });
    } else {
      list = list.map(function (l) {
        if (l.id !== id) { return l; }
        if (action === 'sold') { l.status = 'sold'; }
        if (action === 'unsell') { l.status = 'active'; }
        if (action === 'pin') { l.pinned = !l.pinned; }
        return l;
      });
    }
    saveUserListings(list);
    updateNavCount();
    renderMyListings(app);
  });
}

/* ------------------------------------------------------------------ */
/* Internal sponsoring                                                */
/* ------------------------------------------------------------------ */

function renderSponsoring(app) {
  var requests = loadSponsorRequests();
  var mine = loadUserListings();
  var packRows = INTERNAL_PACKS.map(function (p) {
    return '<tr><td><strong>' + escapeHtml(p.name) + '</strong></td><td>' + escapeHtml(p.benefit) + '</td><td>' + escapeHtml(p.priceLabel) + '</td></tr>';
  }).join('');
  var requestList = requests.length === 0
    ? '<p class="small">No demo requests stored in this browser yet.</p>'
    : '<ul class="tight">' + requests.map(function (r) {
      return '<li>' + escapeHtml(r.packName) + ' for “' + escapeHtml(r.title) + '” (' + escapeHtml(r.ref) + ') — demo request only, no payment taken, no pin applied by this request. Stored ' + escapeHtml(r.createdAt) + '.</li>';
    }).join('') + '</ul>';

  app.innerHTML =
    '<h1>Internal sponsoring</h1>' +
    '<p class="lead">Pay to pin or highlight your own listing inside Annonces Ghana search results. Sponsoring never changes the item, the price, or the seller — it only changes how prominently the listing is shown.</p>' +
    '<div class="notice notice-warn"><strong>Coming soon — backend not connected.</strong> Sponsoring checkout is not live. No payment is taken on this page, and no pack below can be bought yet. Prices are shown as “Price to confirm” until the platform owner confirms them — no invented price is presented as final.</div>' +
    '<h2>Packs</h2><div class="table-wrap"><table><thead><tr><th>Pack</th><th>What it does</th><th>Price</th></tr></thead><tbody>' + packRows + '</tbody></table></div>' +
    '<p class="small">All pack prices: Price to confirm. Pinned demo examples on the home page are labelled as demo examples and were not paid for.</p>' +
    '<h2>Durations from the supplied model — price to confirm, not for sale</h2>' +
    '<p class="small">The model shows 1-day, 3-day and 7-day internal sponsoring. No price for these durations has been confirmed, so every option below is disabled and labelled “Price to confirm”. Do not treat these durations as a confirmed offer.</p>' +
    '<div class="pack-grid">' + INTERNAL_DURATION_PACKS.map(function (p) {
      return '<article class="card"><div class="card-body"><h3>' + escapeHtml(p.name) + '</h3><p>' + escapeHtml(p.benefit) + '</p><p class="price">Price to confirm</p><p><span class="btn btn-disabled" aria-disabled="true">Buy — not for sale yet</span></p></div></article>';
    }).join('') + '</div>' +
    '<h2>How it will work (when connected)</h2><ol class="steps">' +
    '<li>Choose one of your listings and a pack.</li>' +
    '<li>Pay for sponsoring only, through Paystack Ghana (MTN MoMo, Telecel Cash, cards) — handled by the backend only.</li>' +
    '<li>Your listing is pinned or highlighted for the pack period. Product payment itself stays hand to hand, off this site.</li></ol>' +
    '<h2>Demo request (local only, no payment)</h2>' +
    '<p>Record a sponsoring request in this browser only, to see how the choice would be stored. This does not buy anything and does not apply a pin.</p>' +
    '<form class="stack" id="sponsor-form">' +
    '<div class="field"><label for="s-listing">Your listing</label><select id="s-listing">' +
    (mine.length === 0 ? '<option value="">No listings in this browser yet — publish one first</option>' : mine.map(function (l) {
      return '<option value="' + escapeHtml(l.id) + '">' + escapeHtml(l.title) + ' (' + escapeHtml(l.ref) + ')</option>';
    }).join('')) + '</select></div>' +
    '<div class="field"><label for="s-pack">Pack</label><select id="s-pack">' + INTERNAL_PACKS.map(function (p) {
      return '<option value="' + escapeHtml(p.name) + '">' + escapeHtml(p.name) + ' — Price to confirm</option>';
    }).join('') + '</select></div>' +
    '<div><button class="btn" type="submit"' + (mine.length === 0 ? ' disabled' : '') + '>Save demo request (no payment)</button></div>' +
    '</form>' +
    '<h3>Demo requests stored in this browser</h3>' + requestList +
    '<p><a class="btn btn-secondary" href="#/external-sponsoring">See external ads (Google / Meta) and the budget calculator</a></p>';

  var sForm = document.getElementById('sponsor-form');
  if (sForm) {
    sForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var listing = findListing(document.getElementById('s-listing').value);
      if (!listing) { return; }
      var reqs = loadSponsorRequests();
      reqs.push({ listingId: listing.id, title: listing.title, ref: listing.ref, packName: document.getElementById('s-pack').value, createdAt: new Date().toISOString().slice(0, 10) });
      saveSponsorRequests(reqs);
      renderSponsoring(app);
    });
  }
}

/* ------------------------------------------------------------------ */
/* External sponsoring + calculator (whole pesewas, 5% / 95%)        */
/* ------------------------------------------------------------------ */

function renderExternalSponsoring(app) {
  var packCards = EXTERNAL_PACKS.map(function (p) {
    return '<article class="card"><div class="card-body"><h3>' + escapeHtml(p.name) + '</h3><p>' + escapeHtml(p.benefit) + '</p><p class="price">Price to confirm</p><p class="small">Budget is separate from the pack price label above: you choose an ad budget in the calculator, and the split below always applies.</p></div></article>';
  }).join('');

  app.innerHTML =
    '<h1>External sponsoring — Google / Meta ads</h1>' +
    '<p class="lead">Use part of your budget to advertise a listing outside Annonces Ghana, on Google and Meta. The ad launch itself is a stub only: no real campaign is created from this page.</p>' +
    '<div class="notice notice-warn"><strong>Coming soon — backend not connected.</strong> The calculator below works locally in this browser. Checkout is a demo state only: no payment is taken, and no ad is launched. Ad packages are shown as “Price to confirm”.</div>' +
    '<h2>How the budget is split — always, automatically</h2>' +
    '<p>For every ad budget you choose: <strong>5% is the platform commission</strong> and <strong>95% is the ad budget</strong> actually spent on advertising. The split is calculated in whole pesewas, so there are no fractional pesewas.</p>' +
    '<p>Example: 100 GHS = 10,000 pesewas → 500 pesewas commission (5 GHS) + 9,500 pesewas ad budget (95 GHS).</p>' +
    '<div class="panel"><h2>Budget calculator</h2>' +
    '<form class="stack" id="calc-form">' +
    '<div class="field"><label for="c-budget">Your ad budget (GHS)</label><input id="c-budget" type="number" min="0" step="0.01" inputmode="decimal" value="100" required><span class="hint">Enter a budget in Ghana cedis. It is converted to whole pesewas (1 GHS = 100 pesewas).</span></div>' +
    '<div><button class="btn" type="submit">Calculate split</button></div>' +
    '<p class="error" id="c-error" role="alert" hidden></p>' +
    '</form>' +
    '<div class="calc-result" id="calc-result" aria-live="polite"></div></div>' +
    '<h2>Ad packages</h2><div class="grid">' + packCards + '</div>' +
    '<h2>Model packs — price to confirm, not for sale</h2>' +
    '<p class="small">The supplied model shows Starter, Pro and Premium external packs. Their prices are not confirmed, so every option below is disabled and labelled “Price to confirm”. The only confirmed external pack is the Découverte budget of 100 GHS in the calculator above (5 GHS commission + 95 GHS ad budget). The 5% / 95% split applies to the ad budget you choose; it is not an extra charge on top of a confirmed pack price.</p>' +
    '<div class="pack-grid">' + EXTERNAL_MODEL_PACKS.map(function (p) {
      return '<article class="card"><div class="card-body"><h3>' + escapeHtml(p.name) + '</h3><p>' + escapeHtml(p.benefit) + '</p><p class="price">Price to confirm</p><p><span class="btn btn-disabled" aria-disabled="true">Choose pack — not for sale yet</span></p><p class="small">Visibility on Google, Chrome and Meta, targeted by region in Ghana (stub only — no campaign is created).</p></div></article>';
    }).join('') + '</div>' +
    '<h2>Checkout (demo state)</h2>' +
    '<div class="panel"><p>When connected, sponsoring payment will be handled by the backend only, through Paystack Ghana: MTN MoMo, Telecel Cash, and cards. Sponsoring payment is separate from any product payment — products are still paid hand to hand, in person.</p>' +
    '<p><span class="btn btn-disabled" aria-disabled="true">Pay with Paystack — coming soon, backend not connected</span></p>' +
    '<p><a class="btn btn-secondary" href="#/pay">See the payment screen structure (disabled)</a></p>' +
    '<p class="small">This frontend contains no keys and makes no claim that payments work live. The ad-launch function is a stub: choosing a budget here creates no Google or Meta campaign.</p></div>' +
    '<p><a class="btn btn-secondary" href="#/sponsoring">See internal sponsoring (pin / highlight)</a></p>';

  function drawCalc() {
    var errorEl = document.getElementById('c-error');
    var out = document.getElementById('calc-result');
    var budgetGhs = Number(document.getElementById('c-budget').value);
    errorEl.hidden = true;
    if (!Number.isFinite(budgetGhs) || budgetGhs < 0) {
      errorEl.textContent = 'Please enter a budget of 0 GHS or more.';
      errorEl.hidden = false;
      out.innerHTML = '';
      return;
    }
    var totalPesewas = ghsToPesewas(budgetGhs);
    var split = splitBudgetPesewas(totalPesewas);
    out.innerHTML =
      '<div class="calc-box"><strong>' + totalPesewas.toLocaleString('en-US') + ' pesewas</strong><span>Total budget (' + formatGHS(budgetGhs) + ')</span></div>' +
      '<div class="calc-box"><strong>' + split.commission.toLocaleString('en-US') + ' pesewas</strong><span>Platform commission — fixed 5% (' + formatGHS(split.commission / 100) + ')</span></div>' +
      '<div class="calc-box"><strong>' + split.ads.toLocaleString('en-US') + ' pesewas</strong><span>Ad budget — 95% for Google / Meta (' + formatGHS(split.ads / 100) + ')</span></div>';
  }
  document.getElementById('calc-form').addEventListener('submit', function (e) { e.preventDefault(); drawCalc(); });
  document.getElementById('c-budget').addEventListener('input', drawCalc);
  drawCalc();
}

/* ------------------------------------------------------------------ */
/* Trust & verification (Ghana Card — request only, nothing stored)   */
/* ------------------------------------------------------------------ */

function renderTrust(app) {
  var v = loadVerification();
  var statusHtml = v
    ? '<div class="notice notice-warn"><strong>Status: Pending manual verification.</strong><br>Request received for “' + escapeHtml(v.displayName) + '” in ' + escapeHtml(v.neighbourhood) + ', ' + escapeHtml(v.city) + ', ' + escapeHtml(v.region) + '. A person will review it manually. No badge is shown until that manual review is complete — and no badge is shown on any demo seller on this site.</div>'
    : '<div class="notice notice-info"><strong>Status: no verification request in this browser.</strong> Use the form below to request verification. It only records a pending request in this browser for this demo.</div>';

  app.innerHTML =
    '<h1>Trust &amp; verification</h1>' +
    '<p class="lead">Verification is optional. It helps buyers know a seller asked to be checked — it never guarantees an item, and it never replaces meeting in person and checking the item yourself.</p>' +
    statusHtml +
    '<h2>Verification levels</h2>' +
    '<div class="table-wrap"><table><thead><tr><th>Level</th><th>What it means</th><th>Status</th></tr></thead><tbody>' +
    '<tr><td><strong>Level 1 — Phone verified (OTP)</strong></td><td>The seller\'s phone number was checked with a one-time code.</td><td>Not implemented — coming later.</td></tr>' +
    '<tr><td><strong>Level 2 — Ghana Card, manual check</strong></td><td>A person examines the Ghana Card outside this site and records only the decision. No card number and no image of the card is stored — a request only, with a “pending” status.</td><td>Request only (this page). Manual review happens outside this demo.</td></tr>' +
    '<tr><td><strong>Level 3 — Age / activity</strong></td><td>Account age and activity on the platform.</td><td>Not implemented — coming later.</td></tr>' +
    '</tbody></table></div>' +
    '<p><strong>“Verified” does not guarantee an item.</strong> It only means a seller passed one of the checks above. Always meet in person and check the item yourself. No example listing on this site carries a Verified badge.</p>' +
    '<p><a class="btn" href="#/?verifiedOnly=1">Show verified sellers only</a> <span class="small">This opens search with the “verified sellers only” filter on. No verified sellers exist yet in the demo data.</span></p>' +
    '<h2>How verification works</h2><ol class="steps">' +
    '<li>You send a request below, with only your display name and area. No card details are asked for here.</li>' +
    '<li>A person reviews the request manually, outside this demo frontend.</li>' +
    '<li>If the manual review passes, a verification badge may be shown on your listings. Until then the status stays “Pending manual verification”.</li>' +
    '<li>Demo sellers on this site never carry a verification badge, even in examples.</li></ol>' +
    '<h2>What is NOT collected here</h2><ul class="tight">' +
    '<li>Ghana Card number — there is no field for it on this page, and it must never be typed into this site.</li>' +
    '<li>Photo, scan or image upload of any ID — there is no upload on this page.</li>' +
    '<li>Bank details, mobile-money account details, or any account login details.</li>' +
    '<li>Any phone number, unless you choose to add one yourself on the publish form so buyers can contact you.</li></ul>' +
    '<p>If anyone asks you to send a card number, an ID photo, or money in advance “to verify” an account, do not send it. Verification on Annonces Ghana never asks for those things in this form.</p>' +
    '<h2>Request verification (demo)</h2>' +
    '<form class="stack" id="verify-form">' +
    '<div class="field"><label for="v-name">Display name *</label><input id="v-name" required maxlength="60" placeholder="The name shown on your listings"></div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="v-region">Region *</label><select id="v-region" required></select></div>' +
    '<div class="field"><label for="v-city">City *</label><select id="v-city" required></select></div>' +
    '</div>' +
    '<div class="field"><label for="v-neighbourhood">Neighbourhood *</label><select id="v-neighbourhood" required></select></div>' +
    '<div class="field check-row"><input id="v-confirm" type="checkbox" required><label for="v-confirm">I confirm I am requesting manual verification, I understand the status will be “Pending manual verification”, and I have not been asked for — and will not provide here — any Ghana Card number or ID image.</label></div>' +
    '<div><button class="btn" type="submit">Request verification</button></div>' +
    '<p class="small">Demo only: the request is stored in this browser only, as “Pending manual verification”. No real review happens from this page.</p>' +
    '</form>' +
    '<h2>Stay safe when buying or selling</h2><ul class="tight">' +
    '<li>Meet in a public, busy place, in daylight when possible.</li>' +
    '<li>Check the item carefully before paying, and pay only when you collect it, in person.</li>' +
    '<li>Never send money in advance, and never share card numbers, ID photos or bank details.</li>' +
    '<li>For property, always view the property in person before paying anything.</li>' +
    '<li>For animals, always see the animal in person and ask for its health records.</li></ul>';

  var regionSel = document.getElementById('v-region');
  var citySel = document.getElementById('v-city');
  var neighSel = document.getElementById('v-neighbourhood');
  bindGeoSelects(regionSel, citySel, neighSel, '', '', '');
  document.getElementById('verify-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('v-name').value.trim();
    var neighRequired = !!(GEO[regionSel.value] && GEO[regionSel.value][citySel.value] && GEO[regionSel.value][citySel.value].length > 0);
    if (!name || !regionSel.value || !citySel.value || (neighRequired && !neighSel.value) || !document.getElementById('v-confirm').checked) { return; }
    saveVerification({ displayName: name, region: regionSel.value, city: citySel.value, neighbourhood: neighSel.value, status: 'Pending manual verification', createdAt: new Date().toISOString().slice(0, 10) });
    renderTrust(app);
    window.scrollTo(0, 0);
  });
}

/* ------------------------------------------------------------------ */
/* How it works                                                       */
/* ------------------------------------------------------------------ */

function renderHowItWorks(app) {
  app.innerHTML =
    '<h1>How Annonces Ghana works</h1>' +
    '<p class="lead">A simple classifieds site for Ghana. No cart, no delivery, no direct payment for products. You talk to the seller, meet, check the item, and pay in person.</p>' +
    '<ol class="steps">' +
    '<li><strong>Search.</strong> Use text search, category and subcategory, price range, condition, brand and category attributes, region &gt; city &gt; neighbourhood filters, distance (“Near me”, approximate, from a neighbourhood centre), and sorts including most popular (views + WhatsApp contacts — not sales, this site has no checkout).</li>' +
    '<li><strong>Contact on WhatsApp.</strong> On a real seller listing, the button opens WhatsApp with a pre-filled message: product, price, reference and neighbourhood. Demo listings have the button disabled, because they have no real seller.</li>' +
    '<li><strong>Meet hand to hand.</strong> Agree a public meeting place. Check the item before you pay.</li>' +
    '<li><strong>Pay on pickup, in person.</strong> Cash or mobile money on receipt, agreed between buyer and seller at pickup. No product payment goes through this site.</li>' +
    '<li><strong>Sell free, up to 5 listings.</strong> Publish up to ' + FREE_LIMIT + ' active listings free. Your listings are stored in this browser only for this demo.</li>' +
    '<li><strong>Optional sponsoring.</strong> Pin or highlight a listing inside the site, or advertise it externally on Google / Meta. Sponsoring checkout is not connected yet, pack prices are “Price to confirm”, and external ad launch is a stub.</li></ol>' +
    '<h2>What this site does not do</h2><ul class="tight">' +
    '<li>No cart and no checkout for products.</li>' +
    '<li>No delivery service and no delivery fleet.</li>' +
    '<li>No holding of buyer money for products.</li>' +
    '<li>No real seller contact on demo listings — every demo listing is labelled EXAMPLE.</li>' +
    '<li>No verification badge on any demo seller, and no collection of Ghana Card numbers or ID images.</li></ul>' +
    '<p><a class="btn" href="#/">Search listings</a> <a class="btn btn-secondary" href="#/publish">Publish an ad</a></p>';
}

/* ------------------------------------------------------------------ */
/* Search & filters screen (model screen 3 structure)                 */
/* ------------------------------------------------------------------ */

function parseHashQuery() {
  var hash = (typeof window !== 'undefined' && window.location) ? (window.location.hash || '') : '';
  var qIndex = hash.indexOf('?');
  var params = {};
  if (qIndex !== -1) {
    var search = new URLSearchParams(hash.slice(qIndex + 1));
    search.forEach(function (value, key) { params[key] = value; });
  }
  return params;
}

function renderSearch(app) {
  var initial = parseHomeQuery();
  app.innerHTML =
    '<h1>Search &amp; filters</h1>' +
    '<p class="lead">Choose a place, a category and a price range. “Apply filters” takes you to the filtered list, with the filters in the page address so the result can be shared.</p>' +
    '<div class="cat-chips" id="s-regions" aria-label="Regions">' +
    '<button class="cat-chip" type="button" data-region="">All regions</button>' +
    Object.keys(GEO).map(function (r) {
      return '<button class="cat-chip" type="button" data-region="' + escapeHtml(r) + '">' + escapeHtml(r) + '</button>';
    }).join('') + '</div>' +
    '<form class="stack" id="search-form">' +
    '<div class="field"><label for="s-q">Search</label><input id="s-q" type="search" placeholder="Phone, sofa, car, apartment…"></div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="s-category">Category</label><select id="s-category"></select></div>' +
    '<div class="field"><label for="s-subcategory">Subcategory</label><select id="s-subcategory"></select></div>' +
    '</div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="s-region">Region</label><select id="s-region"></select></div>' +
    '<div class="field"><label for="s-city">City</label><select id="s-city"></select></div>' +
    '</div>' +
    '<div class="field"><label for="s-neighbourhood">Neighbourhood</label><select id="s-neighbourhood"></select></div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="s-min">Min price (GHS)</label><input id="s-min" type="number" min="0" inputmode="decimal"></div>' +
    '<div class="field"><label for="s-max">Max price (GHS)</label><input id="s-max" type="number" min="0" inputmode="decimal"></div>' +
    '</div>' +
    '<div class="field"><label for="s-condition">Condition</label><select id="s-condition"><option value="">Any condition</option>' + CONDITIONS.map(function (c) {
      return '<option value="' + escapeHtml(c) + '">' + escapeHtml(c) + '</option>';
    }).join('') + '</select></div>' +
    '<div class="field"><label for="s-radius">Distance</label><select id="s-radius"></select></div>' +
    '<div class="field check-row"><input id="s-sponsored" type="checkbox"><label for="s-sponsored">Sponsored / featured listings only</label></div>' +
    '<div class="field check-row"><input id="s-verified" type="checkbox"><label for="s-verified">Verified sellers only</label></div>' +
    '<div><button class="btn" type="submit">Apply filters</button> <a class="btn btn-secondary" href="#/">Show all listings</a></div>' +
    '<p class="small">Distance is approximate, from a neighbourhood or city centre — never a seller\'s precise address. “Verified sellers only” currently shows no listings: no example listing carries a Verified badge.</p>' +
    '</form>';

  var qEl = document.getElementById('s-q');
  var categorySel = document.getElementById('s-category');
  var subSel = document.getElementById('s-subcategory');
  var regionSel = document.getElementById('s-region');
  var citySel = document.getElementById('s-city');
  var neighSel = document.getElementById('s-neighbourhood');
  qEl.value = initial.q || '';
  categorySel.innerHTML = categoryOptions(initial.category, true);
  subSel.innerHTML = subcategoryOptions(initial.category, initial.subcategory, true);
  bindGeoSelects(regionSel, citySel, neighSel, initial.region, initial.city, initial.neighbourhood);
  document.getElementById('s-min').value = initial.minPrice || '';
  document.getElementById('s-max').value = initial.maxPrice || '';
  document.getElementById('s-condition').value = initial.condition || '';
  document.getElementById('s-radius').innerHTML = selectOptions(RADIUS_OPTIONS, initial.radiusKm, null);
  document.getElementById('s-sponsored').checked = !!initial.featuredOnly;
  document.getElementById('s-verified').checked = !!initial.verifiedOnly;

  categorySel.addEventListener('change', function () {
    subSel.innerHTML = subcategoryOptions(categorySel.value, '', true);
  });
  document.getElementById('s-regions').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-region]') : null;
    if (!btn) { return; }
    regionSel.value = btn.getAttribute('data-region');
    regionSel.dispatchEvent(new Event('change'));
  });

  document.getElementById('search-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var filters = {
      q: qEl.value, category: categorySel.value, subcategory: subSel.value,
      minPrice: document.getElementById('s-min').value, maxPrice: document.getElementById('s-max').value,
      condition: document.getElementById('s-condition').value, brand: initial.brand || '',
      region: regionSel.value, city: citySel.value, neighbourhood: neighSel.value,
      sellerType: initial.sellerType || '', verifiedOnly: document.getElementById('s-verified').checked,
      featuredOnly: document.getElementById('s-sponsored').checked,
      postedWithin: initial.postedWithin || '', sort: initial.sort || 'featured',
      radiusKm: document.getElementById('s-radius').value, attrs: initial.attrs || {}
    };
    window.location.hash = homeQueryString(filters);
  });
}

/* ------------------------------------------------------------------ */
/* Seller profile                                                     */
/* ------------------------------------------------------------------ */

function renderSellerProfile(app, encodedName) {
  var name = '';
  try { name = decodeURIComponent(encodedName || ''); } catch (e) { name = encodedName || ''; }
  var listings = name ? listingsBySeller(name) : [];
  if (!name || listings.length === 0) {
    app.innerHTML = '<h1>Seller not found</h1><p>No active listings were found for that seller name in the demo data or in this browser.</p><p><a class="btn btn-secondary" href="#/">Back to search</a></p>';
    return;
  }
  var isExampleLabel = name === 'Example Seller';
  app.innerHTML =
    '<p><a href="#/">&larr; Back to search</a></p>' +
    '<h1>' + escapeHtml(name) + '</h1>' +
    '<p class="lead">' + (isExampleLabel
      ? 'Demo seller label shared by all example listings. This is not a real person, and no contact details exist behind these listings.'
      : 'Seller profile for listings published in this browser under this display name.') + '</p>' +
    '<p><strong>' + listings.length + ' active listing' + (listings.length === 1 ? '' : 's') + '.</strong> ' +
    (isExampleLabel ? 'Verified: no. Example listings never carry a Verified badge.' : 'Verified: no badge is shown until a manual verification review is complete.') + '</p>' +
    '<p><a class="btn btn-secondary" href="#/trust">About verification</a> <a class="btn btn-secondary" href="#/messages">Messages (demo)</a></p>' +
    '<div class="grid">' + sortListings(listings).map(function (l) { return listingCard(l, savedUserLoc || null); }).join('') + '</div>';
}

/* ------------------------------------------------------------------ */
/* Seller dashboard (model screen 6 structure, demo / local only)     */
/* ------------------------------------------------------------------ */

function renderDashboard(app) {
  var mine = loadUserListings();
  var activeCount = mine.filter(function (l) { return l.status === 'active'; }).length;
  var store = loadMessageStore();
  var requests = loadSponsorRequests();
  var v = loadVerification();
  var verificationText = v
    ? 'Pending manual verification — request for “' + v.displayName + '” in ' + v.neighbourhood + ', ' + v.city + ', ' + v.region + '.'
    : 'No verification request in this browser.';
  app.innerHTML =
    '<h1>Dashboard</h1>' +
    '<p class="lead">Demo dashboard. Sign-in is not connected yet, so this page shows only what is stored in this browser. Nothing here is shared with another device.</p>' +
    '<div class="notice notice-warn"><strong>Demo — no account.</strong> There is no signed-in seller yet. When Supabase Auth is connected, your listings, messages and payments will belong to your account. Until then, everything below is local to this browser.</div>' +
    '<div class="stat-grid">' +
    '<div class="stat-box"><strong>' + activeCount + ' / ' + FREE_LIMIT + '</strong><span>Free active listings</span></div>' +
    '<div class="stat-box"><strong>' + mine.length + '</strong><span>Your listings in this browser</span></div>' +
    '<div class="stat-box"><strong>' + store.conversations.length + '</strong><span>Demo conversations</span></div>' +
    '<div class="stat-box"><strong>' + requests.length + '</strong><span>Demo sponsoring requests</span></div>' +
    '</div>' +
    '<div class="panel"><h2>Go further (Pro) — price to confirm</h2>' +
    '<p>Publishing more than ' + FREE_LIMIT + ' active listings would need a paid plan. No plan or price is confirmed, so no upgrade is sold here.</p>' +
    '<p><span class="btn btn-disabled" aria-disabled="true">View Pro options — price to confirm</span></p></div>' +
    '<ul class="menu-list">' +
    '<li><a href="#/my-listings">My listings &rsaquo;</a></li>' +
    '<li><a href="#/external-sponsoring">My campaigns &rsaquo;</a></li>' +
    '<li><a href="#/payments">My payments &rsaquo;</a></li>' +
    '<li><a href="#/trust">Verification (Ghana Card, request only) &rsaquo;</a></li>' +
    '<li><a href="#/location">Location &rsaquo;</a></li>' +
    '</ul>' +
    '<h2>Verification status</h2><p>' + escapeHtml(verificationText) + '</p>' +
    '<h2>Request verification (demo, no ID photo, no ID number)</h2>' +
    '<p class="small">This form asks only for a display name and an area. There is no field for a Ghana Card number and no photo upload, and none must ever be typed here.</p>' +
    '<form class="stack" id="dash-verify-form">' +
    '<div class="field"><label for="d-name">Display name *</label><input id="d-name" required maxlength="60"></div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="d-region">Region *</label><select id="d-region" required></select></div>' +
    '<div class="field"><label for="d-city">City *</label><select id="d-city" required></select></div>' +
    '</div>' +
    '<div class="field"><label for="d-neighbourhood">Neighbourhood *</label><select id="d-neighbourhood" required></select></div>' +
    '<div class="field check-row"><input id="d-confirm" type="checkbox" required><label for="d-confirm">I confirm this is a request for manual verification only. I will not provide any Ghana Card number or ID image here.</label></div>' +
    '<div><button class="btn" type="submit">Request verification</button></div>' +
    '</form>' +
    '<h2>Settings &amp; sign-out</h2>' +
    '<p><button class="btn btn-secondary" type="button" id="dash-settings">Settings</button> <button class="btn btn-secondary" type="button" id="dash-logout">Sign out</button></p>' +
    '<p class="small" id="dash-auth-note" hidden>Settings and sign-out are not available yet: sign-in (Supabase Auth) is not connected. Nothing is signed in from this page.</p>';

  var regionSel = document.getElementById('d-region');
  var citySel = document.getElementById('d-city');
  var neighSel = document.getElementById('d-neighbourhood');
  bindGeoSelects(regionSel, citySel, neighSel, '', '', '');
  document.getElementById('dash-verify-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('d-name').value.trim();
    var neighRequired = !!(GEO[regionSel.value] && GEO[regionSel.value][citySel.value] && GEO[regionSel.value][citySel.value].length > 0);
    if (!name || !regionSel.value || !citySel.value || (neighRequired && !neighSel.value) || !document.getElementById('d-confirm').checked) { return; }
    saveVerification({ displayName: name, region: regionSel.value, city: citySel.value, neighbourhood: neighSel.value, status: 'Pending manual verification', createdAt: new Date().toISOString().slice(0, 10) });
    renderDashboard(app);
    window.scrollTo(0, 0);
  });
  document.getElementById('dash-settings').addEventListener('click', function () { document.getElementById('dash-auth-note').hidden = false; });
  document.getElementById('dash-logout').addEventListener('click', function () { document.getElementById('dash-auth-note').hidden = false; });
}

/* ------------------------------------------------------------------ */
/* Geolocation screen (model screen 11 structure, approximate only)   */
/* ------------------------------------------------------------------ */

function renderLocation(app) {
  var pref = loadLocationPref();
  app.innerHTML =
    '<h1>Choose your region &amp; neighbourhood</h1>' +
    '<p class="lead">Your choice sets the approximate centre used for distance sorting. It is a neighbourhood or city centre only — never a precise address, and no precise address is stored.</p>' +
    (pref ? '<p class="notice notice-info">Saved area: <strong>' + escapeHtml([pref.neighbourhood, pref.city, pref.region].filter(Boolean).join(', ')) + '</strong> (approximate centre).</p>' : '<p class="notice notice-info">No area is saved yet. Distances fall back to the area selected in search, if any.</p>') +
    '<form class="stack" id="location-form">' +
    '<div class="form-row">' +
    '<div class="field"><label for="l-region">Region *</label><select id="l-region" required></select></div>' +
    '<div class="field"><label for="l-city">City *</label><select id="l-city" required></select></div>' +
    '</div>' +
    '<div class="field"><label for="l-neighbourhood">Neighbourhood</label><select id="l-neighbourhood"></select><span class="hint">Some cities have no neighbourhood level recorded — city only is fine.</span></div>' +
    '<div><button class="btn" type="submit">Confirm my location</button> <button class="btn btn-secondary" type="button" id="l-clear">Clear saved area</button></div>' +
    '<div class="field"><button class="btn btn-secondary" type="button" id="l-near-me">Near me — use my location</button><span class="hint">Uses your device location only if you allow it. Only the nearest neighbourhood / city centre is kept for distance sorting.</span></div>' +
    '<p class="small" id="l-status" aria-live="polite"></p>' +
    '</form>' +
    '<p><a class="btn btn-secondary" href="#/">Back to search</a></p>';

  var regionSel = document.getElementById('l-region');
  var citySel = document.getElementById('l-city');
  var neighSel = document.getElementById('l-neighbourhood');
  bindGeoSelects(regionSel, citySel, neighSel, pref ? pref.region : '', pref ? pref.city : '', pref ? pref.neighbourhood : '');
  document.getElementById('location-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!regionSel.value || !citySel.value) { return; }
    var next = { region: regionSel.value, city: citySel.value, neighbourhood: neighSel.value || '' };
    saveLocationPref(next);
    var c = placeCentroid(next.region, next.city, next.neighbourhood);
    if (c) {
      savedUserLoc = { lat: c[0], lon: c[1], label: 'Saved area centre (approximate)' };
      savedGeoMessage = 'Using your saved area centre (approximate).';
    }
    renderLocation(app);
    window.scrollTo(0, 0);
  });
  document.getElementById('l-clear').addEventListener('click', function () {
    saveJson(STORAGE_LOCATION, null);
    savedUserLoc = null;
    savedGeoMessage = '';
    renderLocation(app);
  });
  document.getElementById('l-near-me').addEventListener('click', function () {
    var status = document.getElementById('l-status');
    if (!navigator.geolocation) { status.textContent = 'Geolocation is not available in this browser.'; return; }
    status.textContent = 'Waiting for location permission…';
    navigator.geolocation.getCurrentPosition(function (pos) {
      savedUserLoc = { lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location (approximate)' };
      savedGeoMessage = 'Using your location (approximate). Distances are from neighbourhood centres.';
      status.textContent = 'Location received (approximate). Distances are from neighbourhood centres. No precise address is stored.';
    }, function () {
      status.textContent = 'Location permission was denied or unavailable. Choose a region and city instead.';
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  });
}

/* ------------------------------------------------------------------ */
/* Pay screen structure (model screen 9, DISABLED — no payment)       */
/* ------------------------------------------------------------------ */

function renderPay(app) {
  var params = parseHashQuery();
  var amount = Number(params.amount);
  var amountText = Number.isFinite(amount) && amount > 0 ? formatGHS(amount) : 'No amount selected';
  app.innerHTML =
    '<h1>Secure payment</h1>' +
    '<p class="lead">Payment screen structure only. Checkout is not connected, so no payment can be made from this page and no payment details are collected anywhere on this site.</p>' +
    '<div class="notice notice-warn"><strong>Checkout not connected yet.</strong> Do not enter card or mobile-money details anywhere on this site. When Paystack is connected by the backend, payment will happen on Paystack, not in a form here.</div>' +
    '<h2>Select a payment method</h2>' +
    '<ul class="pay-methods">' +
    '<li>MTN Mobile Money — disabled</li>' +
    '<li>Telecel Cash — disabled</li>' +
    '<li>Bank card — disabled</li>' +
    '</ul>' +
    '<div class="panel"><h2>Amount to pay</h2><p class="price">' + escapeHtml(amountText) + '</p>' +
    '<p class="small">All sponsoring packs are currently “Price to confirm”, so there is no confirmed amount to pay. The confirmed external Découverte budget is 100 GHS (5 GHS commission + 95 GHS ad budget) — see the calculator on the external sponsoring page.</p>' +
    '<p><span class="btn btn-disabled" aria-disabled="true">Pay now — disabled, checkout not connected</span></p>' +
    '<p class="small">Payment secured by Paystack (when connected). This page never asks for card numbers, MoMo numbers or PINs.</p></div>' +
    '<p><a class="btn btn-secondary" href="#/sponsoring">Internal sponsoring</a> <a class="btn btn-secondary" href="#/external-sponsoring">External sponsoring</a></p>';
}

/* ------------------------------------------------------------------ */
/* Payments history (model screen 12, honest empty state)             */
/* ------------------------------------------------------------------ */

function renderPayments(app) {
  var params = parseHashQuery();
  var tab = params.tab === 'sponsoring' || params.tab === 'campaigns' ? params.tab : 'all';
  var requests = loadSponsorRequests();
  var sponsoringRows = requests.length === 0
    ? '<p class="notice notice-info">No sponsoring requests yet. Demo requests you save on the internal sponsoring page appear here, labelled as demo requests only.</p>'
    : '<ul class="tight">' + requests.map(function (r) {
      return '<li><strong>Internal sponsoring (demo request)</strong> — ' + escapeHtml(r.packName) + ' for “' + escapeHtml(r.title) + '” (' + escapeHtml(r.ref) + '), ' + escapeHtml(r.createdAt) + ' — Price to confirm, no payment taken.</li>';
    }).join('') + '</ul>';
  var campaignsBody = '<p class="notice notice-info">No campaigns yet. External ad campaigns are a stub only: no Google or Meta campaign has been created, and no ad budget has been spent. Campaigns will appear here only after Paystack checkout is connected and a campaign is queued by the backend.</p>';
  var body = tab === 'sponsoring' ? sponsoringRows : (tab === 'campaigns' ? campaignsBody : sponsoringRows + campaignsBody);
  app.innerHTML =
    '<h1>My payments</h1>' +
    '<p class="lead">Payment history for sponsoring only. Products are paid hand to hand, in person, and never appear here.</p>' +
    '<div class="pay-tabs" role="tablist">' +
    '<a href="#/payments?tab=all" class="' + (tab === 'all' ? 'is-active' : '') + '">All</a>' +
    '<a href="#/payments?tab=sponsoring" class="' + (tab === 'sponsoring' ? 'is-active' : '') + '">Sponsoring</a>' +
    '<a href="#/payments?tab=campaigns" class="' + (tab === 'campaigns' ? 'is-active' : '') + '">Campaigns</a>' +
    '</div>' +
    '<div class="notice notice-warn"><strong>Demo / not connected.</strong> No real payment exists yet. When Paystack is connected, this page will read <code>sponsorship_transactions</code> from the backend — never from this browser alone.</div>' +
    body +
    '<p><a class="btn btn-secondary" href="#/sponsoring">Internal sponsoring</a> <a class="btn btn-secondary" href="#/external-sponsoring">External sponsoring</a></p>';
}

/* ------------------------------------------------------------------ */
/* Instant messaging — DEMO ONLY (this browser only)                  */
/* ------------------------------------------------------------------ */

function renderMessagesList(app) {
  var store = loadMessageStore();
  var convs = store.conversations.slice().sort(function (a, b) { return String(b.updatedAt).localeCompare(String(a.updatedAt)); });
  var rows = convs.length === 0
    ? '<p class="notice notice-info">No conversations yet. Open a listing and tap “Message seller (demo)” to start one. Demo messages stay in this browser only and are not sent to another phone.</p>'
    : '<ul class="msg-list">' + convs.map(function (c) {
      var msgs = messagesFor(c.id);
      var last = msgs[msgs.length - 1];
      var unread = msgs.filter(function (m) { return m.sender === 'seller' && !m.read; }).length;
      return '<li class="msg-row"><a href="#/messages/' + encodeURIComponent(c.listingId) + '">' + escapeHtml(c.listingTitle) + '</a>' +
        '<p class="meta">' + escapeHtml(c.sellerName) + ' · ' + escapeHtml(c.place) + ' · Ref: ' + escapeHtml(c.listingRef) + '</p>' +
        '<p>' + (last ? escapeHtml(last.body.slice(0, 120)) : 'No messages yet.') + '</p>' +
        '<p class="small">' + (last ? escapeHtml(last.createdAt.slice(0, 16).replace('T', ' ')) : '') +
        (unread > 0 ? ' · ' + unread + ' unread' : '') +
        (isBlocked(c.id) ? ' · <span class="badge">Blocked (demo)</span>' : '') +
        (isReported(c.id) ? ' · <span class="badge">Reported (demo)</span>' : '') + '</p></li>';
    }).join('') + '</ul>';
  app.innerHTML =
    '<h1>Messages</h1>' +
    '<div class="notice notice-warn"><strong>Demo messaging — this browser only.</strong> Messages are stored in this browser only (localStorage) and are not sent to another phone. No seller reply will arrive in this demo. Real messaging needs a new Supabase project with the messages tables applied — see the migration draft <code>supabase/migrations/0003_messages.sql</code>.</div>' +
    rows +
    '<p><a class="btn" href="#/">Browse listings</a> <a class="btn btn-secondary" href="#/dashboard">Dashboard</a></p>';
}

function renderThread(app, listingId) {
  var listing = findListing(listingId);
  if (!listing) {
    app.innerHTML = '<h1>Conversation not found</h1><p>That listing does not exist in the demo data or in this browser.</p><p><a class="btn btn-secondary" href="#/messages">Back to Messages</a></p>';
    return;
  }
  var convId = conversationIdFor(listing.id);
  var store = loadMessageStore();
  var conv = null;
  store.conversations.forEach(function (c) { if (c.id === convId) { conv = c; } });
  if (!conv) {
    conv = { id: convId, listingId: listing.id, listingTitle: listing.title, listingRef: listing.ref, sellerName: listing.sellerName, priceGhs: listing.priceGhs, place: placeLabel(listing), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  }
  var blocked = isBlocked(convId);
  var reported = isReported(convId);
  var msgs = messagesFor(convId);
  if (msgs.some(function (m) { return m.sender === 'seller' && !m.read; })) {
    var all = loadMessageStore();
    all.messages.forEach(function (m) { if (m.conversationId === convId && m.sender === 'seller') { m.read = true; } });
    saveMessageStore(all);
    msgs = messagesFor(convId);
    updateNavCount();
  }
  var bubbles = msgs.length === 0
    ? '<p class="notice notice-info">No messages yet. Write the first message below. It will stay in this browser only — the seller will not receive it in this demo.</p>'
    : '<div class="msg-thread">' + msgs.map(function (m) {
      return '<div class="msg-bubble' + (m.sender === 'me' ? ' mine' : '') + '">' + escapeHtml(m.body) +
        '<span class="msg-meta">' + (m.sender === 'me' ? 'You · Sent' : escapeHtml(listing.sellerName)) + ' · ' + escapeHtml(String(m.createdAt).slice(0, 16).replace('T', ' ')) + '</span></div>';
    }).join('') + '</div>';

  app.innerHTML =
    '<p><a href="#/messages">&larr; All messages</a> · <a href="#/listing/' + encodeURIComponent(listing.id) + '">View listing</a></p>' +
    '<h1>' + escapeHtml(listing.title) + '</h1>' +
    '<p class="meta">' + escapeHtml(formatGHS(listing.priceGhs)) + ' · ' + escapeHtml(placeLabel(listing)) + ' · Ref: ' + escapeHtml(listing.ref) + ' · Seller: ' + escapeHtml(listing.sellerName) + (listing.isDemo ? ' (example seller — not a real person)' : '') + '</p>' +
    '<div class="notice notice-warn"><strong>Demo — messages stay in this browser only.</strong> Nothing you write here is sent to another phone, and no reply will arrive. Meet hand to hand, check the item in person, and pay only when you collect it. Never send money in advance. Never share codes, ID photos, Ghana Card numbers or bank details.</div>' +
    (blocked ? '<div class="notice notice-danger"><strong>This conversation is blocked (demo, this browser only).</strong> You cannot send messages here until you unblock it.</div>' : '') +
    (reported ? '<div class="notice notice-warn"><strong>Reported (demo, local only).</strong> This report is stored in this browser only. No moderator is notified in this demo.</div>' : '') +
    bubbles +
    '<form class="msg-form" id="msg-form">' +
    '<div class="field"><label for="msg-body">Message (text only)</label><textarea id="msg-body" maxlength="1000" placeholder="Ask if it is still available, and where you can meet…" ' + (blocked ? 'disabled' : '') + '></textarea><span class="hint">Text only. No photos, no calls, no attachments in this demo.</span></div>' +
    '<div><button class="btn" type="submit"' + (blocked ? ' disabled' : '') + '>Send (demo only)</button> ' +
    '<button class="btn btn-secondary" type="button" id="msg-block">' + (blocked ? 'Unblock' : 'Block') + '</button> ' +
    '<button class="btn btn-danger" type="button" id="msg-report">Report</button></div>' +
    '<p class="small">Sending stores the message in this browser only. The WhatsApp button on the listing stays available separately for real contact, when a real seller number exists.</p>' +
    '</form>';

  document.getElementById('msg-block').addEventListener('click', function () {
    var blocks = loadBlocks();
    if (blocked) {
      saveBlocks(blocks.filter(function (id) { return id !== convId; }));
    } else {
      if (blocks.indexOf(convId) === -1) { blocks.push(convId); saveBlocks(blocks); }
    }
    renderThread(app, listingId);
  });
  document.getElementById('msg-report').addEventListener('click', function () {
    var reports = loadReports();
    if (reports.indexOf(convId) === -1) { reports.push(convId); saveReports(reports); }
    renderThread(app, listingId);
  });
  var form = document.getElementById('msg-form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (isBlocked(convId)) { return; }
    var body = document.getElementById('msg-body').value;
    var sent = sendDemoMessage(listing, body);
    if (!sent) { return; }
    renderThread(app, listingId);
  });
}

function renderMessages(app, listingId) {
  if (listingId) { renderThread(app, listingId); }
  else { renderMessagesList(app); }
}

/* ------------------------------------------------------------------ */
/* Router                                                             */
/* ------------------------------------------------------------------ */

function render() {
  var app = document.getElementById('app');
  var hash = window.location.hash || '#/';
  var path = hash.replace(/^#\/?/, '').split('?')[0];
  var parts = path.split('/');
  var route = parts[0] || '';
  restoreLocationPreference();
  updateNavCount();
  updateBottomNav(route);
  if (route === '' ) { renderHome(app); }
  else if (route === 'listing' && parts[1]) { renderDetail(app, decodeURIComponent(parts[1])); }
  else if (route === 'publish') { renderPublish(app); }
  else if (route === 'my-listings') { renderMyListings(app); }
  else if (route === 'search') { renderSearch(app); }
  else if (route === 'messages') { renderMessages(app, parts[1] ? decodeURIComponent(parts[1]) : null); }
  else if (route === 'seller' && parts[1]) { renderSellerProfile(app, parts[1]); }
  else if (route === 'dashboard') { renderDashboard(app); }
  else if (route === 'location') { renderLocation(app); }
  else if (route === 'pay') { renderPay(app); }
  else if (route === 'payments') { renderPayments(app); }
  else if (route === 'sponsoring') { renderSponsoring(app); }
  else if (route === 'external-sponsoring') { renderExternalSponsoring(app); }
  else if (route === 'trust') { renderTrust(app); }
  else if (route === 'how-it-works') { renderHowItWorks(app); }
  else {
    app.innerHTML = '<h1>Page not found</h1><p>The page you asked for does not exist.</p><p><a class="btn btn-secondary" href="#/">Back to home</a></p>';
  }
  var main = document.getElementById('app');
  if (main) { main.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
}

/* Browser-only startup: skipped when loaded in Node for testing. */
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  registerContactListener();
  window.addEventListener('hashchange', render);
  render();
}

/* Expose pure functions for testing. */
if (typeof window !== 'undefined') {
  window.AnnoncesGhana = {
    buildWhatsAppUrl: buildWhatsAppUrl,
    splitBudgetPesewas: splitBudgetPesewas,
    digitsFromPhone: digitsFromPhone,
    formatGHS: formatGHS,
    ghsToPesewas: ghsToPesewas,
    generateReference: generateReference,
    FREE_LIMIT: FREE_LIMIT,
    EXAMPLE_LABEL: EXAMPLE_LABEL,
    haversineKm: haversineKm,
    listingCentroid: listingCentroid,
    listingDistanceKm: listingDistanceKm,
    popularityScore: popularityScore,
    isPopular: isPopular,
    filteredListings: filteredListings,
    sortListings: sortListings,
    TAXONOMY: TAXONOMY,
    GEO: GEO,
    CENTROIDS: CENTROIDS,
    DEMO_LISTINGS: DEMO_LISTINGS,
    POPULARITY_THRESHOLD: POPULARITY_THRESHOLD,
    taxonomyCategoryOf: taxonomyCategoryOf,
    taxonomySubcategoryOf: taxonomySubcategoryOf,
    LEGACY_CATEGORY_MAP: LEGACY_CATEGORY_MAP
  };
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    buildWhatsAppUrl: buildWhatsAppUrl,
    splitBudgetPesewas: splitBudgetPesewas,
    digitsFromPhone: digitsFromPhone,
    formatGHS: formatGHS,
    ghsToPesewas: ghsToPesewas,
    generateReference: generateReference,
    FREE_LIMIT: FREE_LIMIT,
    EXAMPLE_LABEL: EXAMPLE_LABEL,
    haversineKm: haversineKm,
    listingCentroid: listingCentroid,
    listingDistanceKm: listingDistanceKm,
    popularityScore: popularityScore,
    isPopular: isPopular,
    filteredListings: filteredListings,
    sortListings: sortListings,
    TAXONOMY: TAXONOMY,
    GEO: GEO,
    CENTROIDS: CENTROIDS,
    DEMO_LISTINGS: DEMO_LISTINGS,
    POPULARITY_THRESHOLD: POPULARITY_THRESHOLD,
    taxonomyCategoryOf: taxonomyCategoryOf,
    taxonomySubcategoryOf: taxonomySubcategoryOf,
    LEGACY_CATEGORY_MAP: LEGACY_CATEGORY_MAP
  };
}
