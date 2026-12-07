'use strict';

/* Annonces Ghana — static frontend.
   Demo listings have no phone number and no real seller.
   Seller-created listings live in localStorage only, in this browser.
   No checkout here is live: sponsoring checkout is a demo state only. */

/* ------------------------------------------------------------------ */
/* Geography: Region > City > Neighbourhood (real place names only)   */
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
    'Cape Coast': ['Cape Coast Central', 'Abura', 'Pedu'],
    'Kasoa': ['Kasoa Central', 'Iron City']
  },
  'Eastern': {
    'Koforidua': ['Koforidua Central', 'Gallaway', 'Suhum Road'],
    'Nkawkaw': ['Nkawkaw Central']
  },
  'Northern': {
    'Tamale': ['Tamale Central', 'Lamashegu', 'Sagnarigu'],
    'Yendi': ['Yendi Central']
  },
  'Volta': {
    'Ho': ['Ho Central', 'Fiave'],
    'Hohoe': ['Hohoe Central']
  },
  'Bono': {
    'Sunyani': ['Sunyani Central', 'Penkwase'],
    'Berekum': ['Berekum Central']
  }
};

var CATEGORIES = ['Phones', 'Cars', 'Furniture', 'Fashion', 'Electronics', 'Property', 'Jobs & Services', 'Animals', 'Other'];
var CONDITIONS = ['New', 'Like new', 'Good', 'Fair', 'For parts / repair', 'Service (no condition)'];
var FREE_LIMIT = 5;
var STORAGE_LISTINGS = 'annonces-ghana:my-listings:v1';
var STORAGE_VERIFICATION = 'annonces-ghana:verification:v1';
var STORAGE_SPONSOR_REQUESTS = 'annonces-ghana:sponsor-requests:v1';
var EXAMPLE_LABEL = 'EXAMPLE — demo data, no real seller';

/* ------------------------------------------------------------------ */
/* Demo listings: every one carries the EXAMPLE label, no phone.      */
/* ------------------------------------------------------------------ */
var DEMO_LISTINGS = [
  {
    id: 'demo-1', ref: 'AG-DEMO01', title: 'Smartphone, 128 GB storage, good battery',
    priceGhs: 2850, priceNote: '', category: 'Phones', condition: 'Good',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'East Legon',
    description: 'Example phone listing for layout and filter demonstration only. Screen, battery and storage are described as examples, not as a real item for sale.',
    sellerName: 'Example Seller', phone: null, pinned: true, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-2', ref: 'AG-DEMO02', title: 'Family saloon car, automatic, well maintained (example)',
    priceGhs: 85000, priceNote: '', category: 'Cars', condition: 'Good',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Asokwa',
    description: 'Example car listing for demonstration only. No real vehicle, owner or viewing arrangement exists behind this listing.',
    sellerName: 'Example Seller', phone: null, pinned: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-3', ref: 'AG-DEMO03', title: 'Three-seater fabric sofa',
    priceGhs: 1200, priceNote: '', category: 'Furniture', condition: 'Like new',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Madina',
    description: 'Example furniture listing for demonstration only. Dimensions and condition are illustrative and no real sofa is offered.',
    sellerName: 'Example Seller', phone: null, pinned: true, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-4', ref: 'AG-DEMO04', title: 'Men\'s tailored shirt and trousers set',
    priceGhs: 180, priceNote: '', category: 'Fashion', condition: 'New',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Osu',
    description: 'Example fashion listing for demonstration only. Sizes and fabric are illustrative and no real clothing is offered.',
    sellerName: 'Example Seller', phone: null, pinned: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-5', ref: 'AG-DEMO05', title: 'Smart television, large screen',
    priceGhs: 2100, priceNote: '', category: 'Electronics', condition: 'Good',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Adum',
    description: 'Example electronics listing for demonstration only. Screen size and features are illustrative and no real television is offered.',
    sellerName: 'Example Seller', phone: null, pinned: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-6', ref: 'AG-DEMO06', title: 'Two-bedroom apartment, gated compound (example)',
    priceGhs: 3500, priceNote: 'per month', category: 'Property', condition: 'Service (no condition)',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'East Legon',
    description: 'Example property listing for demonstration only. No real apartment, landlord or viewing exists behind this listing. Always view a property in person before paying anything.',
    sellerName: 'Example Seller', phone: null, pinned: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-7', ref: 'AG-DEMO07', title: 'Plumbing repairs and installations',
    priceGhs: 150, priceNote: 'starting price', category: 'Jobs & Services', condition: 'Service (no condition)',
    region: 'Ashanti', city: 'Kumasi', neighbourhood: 'Bantama',
    description: 'Example service listing for demonstration only. No real tradesperson is behind this listing. Agree the job and price in person before work starts.',
    sellerName: 'Example Seller', phone: null, pinned: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-8', ref: 'AG-DEMO08', title: 'Healthy puppies, vaccinated (example)',
    priceGhs: 900, priceNote: '', category: 'Animals', condition: 'New',
    region: 'Greater Accra', city: 'Accra', neighbourhood: 'Adenta',
    description: 'Example animal listing for demonstration only. No real animals are offered. Always see an animal in person and check its health records before agreeing anything.',
    sellerName: 'Example Seller', phone: null, pinned: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  },
  {
    id: 'demo-9', ref: 'AG-DEMO09', title: 'Front-load washing machine',
    priceGhs: 1750, priceNote: '', category: 'Electronics', condition: 'Like new',
    region: 'Western', city: 'Takoradi', neighbourhood: 'Anaji',
    description: 'Example appliance listing for demonstration only. Capacity and condition are illustrative and no real machine is offered.',
    sellerName: 'Example Seller', phone: null, pinned: false, status: 'active', isDemo: true,
    exampleLabel: 'EXAMPLE — demo data, no real seller', photoUrl: ''
  }
];

var INTERNAL_PACKS = [
  { name: 'Pin for 7 days', benefit: 'Listing pinned near the top of search results for 7 days.', priceLabel: 'Price to confirm' },
  { name: 'Pin for 30 days', benefit: 'Listing pinned near the top of search results for 30 days.', priceLabel: 'Price to confirm' },
  { name: 'Highlight for 7 days', benefit: 'Visual highlight (gold border) on search results for 7 days.', priceLabel: 'Price to confirm' },
  { name: 'Highlight for 30 days', benefit: 'Visual highlight (gold border) on search results for 30 days.', priceLabel: 'Price to confirm' },
  { name: 'Pin + Highlight for 30 days', benefit: 'Pinned position and visual highlight together for 30 days.', priceLabel: 'Price to confirm' }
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
  if (!listing || !listing.title || !listing.ref || !listing.neighbourhood) { return null; }
  var digits = digitsFromPhone(phone);
  if (!digits) { return null; }
  var priceText = formatGHS(listing.priceGhs);
  if (listing.priceNote) { priceText += ' ' + listing.priceNote; }
  var message = 'Hello, I saw your listing on Annonces Ghana: "' + listing.title + '" — ' + priceText +
    ' (Ref: ' + listing.ref + ') in ' + listing.neighbourhood +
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

function photoPlaceholder(listing, large) {
  return '<div class="photo-placeholder' + (large ? ' large' : '') + '" aria-hidden="true">' +
    escapeHtml(listing.category) + ' · No photo</div>';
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
  return '<a class="btn" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Contact on WhatsApp</a>' +
    '<p class="small">Opens WhatsApp with a pre-filled message (title, price, reference, neighbourhood). Meet hand to hand. No payment is taken here.</p>';
}

function listingCard(listing) {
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
      ? '<a class="btn btn-small" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">Contact on WhatsApp</a>'
      : '<span class="btn btn-disabled btn-small" aria-disabled="true">WhatsApp — no number added</span>';
  }
  return '<article class="card' + (listing.pinned ? ' is-pinned' : '') + '">' +
    photoPlaceholder(listing, false) +
    '<div class="card-body">' +
    '<p>' + badges + '</p>' +
    '<h3><a href="#/listing/' + encodeURIComponent(listing.id) + '">' + escapeHtml(listing.title) + '</a></h3>' +
    '<p class="price">' + escapeHtml(priceText) + '</p>' +
    '<p class="meta">' + escapeHtml(listing.category) + ' · ' + escapeHtml(listing.neighbourhood) + ', ' + escapeHtml(listing.city) + ', ' + escapeHtml(listing.region) + ' · Ref: ' + escapeHtml(listing.ref) + '</p>' +
    '<p class="desc">' + escapeHtml(listing.description) + '</p>' +
    '<div class="card-actions">' + action +
    '<a class="btn btn-secondary btn-small" href="#/listing/' + encodeURIComponent(listing.id) + '">View details</a></div>' +
    '</div></article>';
}

function sortListings(list) {
  return list.slice().sort(function (a, b) {
    if (!!a.pinned !== !!b.pinned) { return a.pinned ? -1 : 1; }
    return String(b.id).localeCompare(String(a.id));
  });
}

function updateNavCount() {
  var el = document.getElementById('nav-count');
  if (!el) { return; }
  var count = activeUserListings().length;
  el.textContent = count > 0 ? count + ' / ' + FREE_LIMIT : '';
}

/* ------------------------------------------------------------------ */
/* Home / search                                                      */
/* ------------------------------------------------------------------ */

function filteredListings(filters) {
  var q = (filters.q || '').trim().toLowerCase();
  return allListings().filter(function (l) {
    if (l.status !== 'active') { return false; }
    if (filters.category && l.category !== filters.category) { return false; }
    if (filters.region && l.region !== filters.region) { return false; }
    if (filters.city && l.city !== filters.city) { return false; }
    if (filters.neighbourhood && l.neighbourhood !== filters.neighbourhood) { return false; }
    if (q) {
      var hay = (l.title + ' ' + l.description + ' ' + l.category + ' ' + l.neighbourhood + ' ' + l.city + ' ' + l.region + ' ' + l.ref).toLowerCase();
      if (hay.indexOf(q) === -1) { return false; }
    }
    return true;
  });
}

function renderHome(app) {
  app.innerHTML =
    '<h1>Buy and sell in Ghana, hand to hand</h1>' +
    '<p class="lead">Search listings in Greater Accra, Ashanti and beyond. Contact the seller directly on WhatsApp and meet in person to collect. No cart, no delivery, no direct payment for products on this site.</p>' +
    '<form class="filters" id="filters" aria-label="Search and filter listings">' +
    '<div class="field"><label for="f-q">Search</label><input id="f-q" name="q" type="search" placeholder="Phone, sofa, car, apartment…"></div>' +
    '<div class="field"><label for="f-category">Category</label><select id="f-category">' + categoryOptions('', true) + '</select></div>' +
    '<div class="field"><label for="f-region">Region</label><select id="f-region">' + regionOptions('') + '</select></div>' +
    '<div class="field"><label for="f-city">City</label><select id="f-city">' + cityOptions('', '') + '</select></div>' +
    '<div class="field"><label for="f-neighbourhood">Neighbourhood</label><select id="f-neighbourhood">' + neighbourhoodOptions('', '', '') + '</select></div>' +
    '<div class="field"><button class="btn btn-secondary" type="button" id="f-clear">Clear filters</button></div>' +
    '</form>' +
    '<p class="small">Pinned listings appear first. Every demo listing is labelled EXAMPLE and has no real seller contact.</p>' +
    '<div id="results" aria-live="polite"></div>' +
    '<div class="panel"><h2>Sell something?</h2><p>Publish up to ' + FREE_LIMIT + ' active listings free. Listings you create are stored in this browser only.</p>' +
    '<p><a class="btn" href="#/publish">Publish an ad</a> <a class="btn btn-secondary" href="#/how-it-works">How it works</a></p></div>';

  var form = document.getElementById('filters');
  var results = document.getElementById('results');
  var regionSel = document.getElementById('f-region');
  var citySel = document.getElementById('f-city');
  var neighSel = document.getElementById('f-neighbourhood');

  function readFilters() {
    return {
      q: document.getElementById('f-q').value,
      category: document.getElementById('f-category').value,
      region: regionSel.value, city: citySel.value, neighbourhood: neighSel.value
    };
  }
  function drawResults() {
    var list = sortListings(filteredListings(readFilters()));
    if (list.length === 0) {
      results.innerHTML = '<p class="notice notice-info">No listings match those filters. Try clearing a filter, or <a href="#/publish">publish an ad</a>.</p>';
      return;
    }
    results.innerHTML = '<p class="small">' + list.length + ' listing' + (list.length === 1 ? '' : 's') + ' found.</p><div class="grid">' +
      list.map(listingCard).join('') + '</div>';
  }
  form.addEventListener('input', drawResults);
  form.addEventListener('change', drawResults);
  form.addEventListener('submit', function (e) { e.preventDefault(); drawResults(); });
  regionSel.addEventListener('change', function () {
    citySel.innerHTML = cityOptions(regionSel.value, '');
    neighSel.innerHTML = neighbourhoodOptions(regionSel.value, '', '');
    drawResults();
  });
  citySel.addEventListener('change', function () {
    neighSel.innerHTML = neighbourhoodOptions(regionSel.value, citySel.value, '');
    drawResults();
  });
  document.getElementById('f-clear').addEventListener('click', function () {
    form.reset();
    citySel.innerHTML = cityOptions('', '');
    neighSel.innerHTML = neighbourhoodOptions('', '', '');
    drawResults();
    document.getElementById('f-q').focus();
  });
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
  var exampleNote = listing.isDemo
    ? '<p class="example-label">' + escapeHtml(listing.exampleLabel) + ' — no real seller, no phone number, no contact. Shown only to demonstrate layout, filters and categories.</p>'
    : '<p class="notice notice-info">Your listing, stored in this browser only. Edit it from <a href="#/my-listings">My listings</a>.</p>';
  var photoNote = listing.photoUrl
    ? '<p class="small">Seller photo link (as entered, shown as text only, no image is loaded): ' + escapeHtml(listing.photoUrl) + '</p>'
    : '';
  app.innerHTML =
    '<p><a href="#/">&larr; Back to search</a></p>' +
    '<h1>' + escapeHtml(listing.title) + '</h1>' +
    exampleNote +
    '<div class="detail"><div>' + photoPlaceholder(listing, true) + photoNote + '</div>' +
    '<div><p class="price">' + escapeHtml(priceText) + '</p>' +
    '<dl>' +
    '<dt>Reference</dt><dd>' + escapeHtml(listing.ref) + '</dd>' +
    '<dt>Category</dt><dd>' + escapeHtml(listing.category) + '</dd>' +
    '<dt>Condition</dt><dd>' + escapeHtml(listing.condition) + '</dd>' +
    '<dt>Location</dt><dd>' + escapeHtml(listing.neighbourhood) + ', ' + escapeHtml(listing.city) + ', ' + escapeHtml(listing.region) + '</dd>' +
    '<dt>Seller</dt><dd>' + escapeHtml(listing.sellerName) + (listing.isDemo ? ' (example seller — not a real person)' : '') + '</dd>' +
    '<dt>Status</dt><dd>' + (listing.status === 'sold' ? 'Sold' : 'Active') + (listing.pinned ? ' · Pinned' : '') + '</dd>' +
    '</dl>' +
    '<p>' + escapeHtml(listing.description) + '</p>' +
    whatsappButton(listing) +
    '<div class="notice notice-warn"><strong>Stay safe:</strong> meet in a public place, check the item in person, and pay only when you collect it. Never send money in advance.</div>' +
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
    neighSel.innerHTML = '<option value="">Choose a neighbourhood</option>' + neighbourhoodOptions(regionSel.value, citySel.value, neighbourhood).replace('<option value="">All neighbourhoods</option>', '');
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
    '<div class="field"><label for="p-condition">Condition *</label><select id="p-condition" required>' + conditionOptions('') + '</select></div>' +
    '</div>' +
    '<div class="form-row">' +
    '<div class="field"><label for="p-region">Region *</label><select id="p-region" required></select></div>' +
    '<div class="field"><label for="p-city">City *</label><select id="p-city" required></select></div>' +
    '</div>' +
    '<div class="field"><label for="p-neighbourhood">Neighbourhood *</label><select id="p-neighbourhood" required></select></div>' +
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
    var category = document.getElementById('p-category').value;
    var condition = document.getElementById('p-condition').value;
    var region = regionSel.value, city = citySel.value, neighbourhood = neighSel.value;
    var description = document.getElementById('p-description').value.trim();
    var seller = document.getElementById('p-seller').value.trim();
    var phoneRaw = document.getElementById('p-phone').value.trim();
    var photoUrl = document.getElementById('p-photo').value.trim();
    if (!title) { fail('Please add a title.'); return; }
    if (!priceRaw || !Number.isFinite(price) || price < 0) { fail('Please add a valid price in GHS (0 or more).'); return; }
    if (!category || !condition || !region || !city || !neighbourhood) { fail('Please choose a category, condition, region, city and neighbourhood.'); return; }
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
      category: category, condition: condition,
      region: region, city: city, neighbourhood: neighbourhood,
      description: description, sellerName: seller,
      phone: phoneDigits, pinned: false, status: 'active', isDemo: false,
      exampleLabel: '', photoUrl: photoUrl, createdAt: new Date().toISOString()
    };
    var mine = loadUserListings();
    mine.push(listing);
    saveUserListings(mine);
    updateNavCount();
    var waUrl = listing.phone ? buildWhatsAppUrl(listing.phone, listing) : null;
    var result = document.getElementById('publish-result');
    result.innerHTML =
      '<div class="notice notice-success"><h2 class="success-title">Listing published (this browser only)</h2>' +
      '<p><strong>' + escapeHtml(listing.title) + '</strong> · ' + escapeHtml(formatGHS(listing.priceGhs)) + ' · Ref: <strong>' + escapeHtml(listing.ref) + '</strong> · ' + escapeHtml(listing.neighbourhood) + ', ' + escapeHtml(listing.city) + '</p>' +
      (waUrl
        ? '<p>WhatsApp preview — this is the link buyers will use:</p><p><a class="btn" href="' + escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer">Preview WhatsApp message</a></p><p class="small">The link opens WhatsApp with a pre-filled message containing the title, price, reference and neighbourhood.</p>'
        : '<p>No WhatsApp number was added, so this listing has no working WhatsApp link. Delete it and publish again with a number if you want WhatsApp contact.</p>') +
      '<p><a class="btn btn-secondary" href="#/listing/' + encodeURIComponent(listing.id) + '">View listing</a> <a class="btn btn-secondary" href="#/my-listings">My listings (' + activeUserListings().length + ' / ' + FREE_LIMIT + ')</a></p></div>';
    form.reset();
    citySel.innerHTML = '<option value="">Choose a city</option>';
    neighSel.innerHTML = '<option value="">Choose a neighbourhood</option>';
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
        '<p class="meta">' + escapeHtml(l.neighbourhood) + ', ' + escapeHtml(l.city) + ' · Ref: ' + escapeHtml(l.ref) + '</p>' +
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
    '<h2>Checkout (demo state)</h2>' +
    '<div class="panel"><p>When connected, sponsoring payment will be handled by the backend only, through Paystack Ghana: MTN MoMo, Telecel Cash, and cards. Sponsoring payment is separate from any product payment — products are still paid hand to hand, in person.</p>' +
    '<p><span class="btn btn-disabled" aria-disabled="true">Pay with Paystack — coming soon, backend not connected</span></p>' +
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
    if (!name || !regionSel.value || !citySel.value || !neighSel.value || !document.getElementById('v-confirm').checked) { return; }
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
    '<li><strong>Search.</strong> Use text search, category, and Region &gt; City &gt; Neighbourhood filters — for example Greater Accra &gt; Accra &gt; Madina, or Ashanti &gt; Kumasi &gt; Asokwa.</li>' +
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
/* Router                                                             */
/* ------------------------------------------------------------------ */

function render() {
  var app = document.getElementById('app');
  var hash = window.location.hash || '#/';
  var parts = hash.replace(/^#\/?/, '').split('/');
  var route = parts[0] || '';
  updateNavCount();
  if (route === '' ) { renderHome(app); }
  else if (route === 'listing' && parts[1]) { renderDetail(app, decodeURIComponent(parts[1])); }
  else if (route === 'publish') { renderPublish(app); }
  else if (route === 'my-listings') { renderMyListings(app); }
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
    EXAMPLE_LABEL: EXAMPLE_LABEL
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
    EXAMPLE_LABEL: EXAMPLE_LABEL
  };
}
