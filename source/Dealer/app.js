// Storage keys used in browser localStorage (kept compatible with existing saved dealers)
const STORAGE_KEY = "insightpro_dealers";
const DELETED_KEY = "insightpro_dealers_deleted";

// City options grouped by state
const STATE_CITIES = {
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Kolhapur"],
  "Delhi NCR": ["New Delhi", "Delhi", "Gurugram", "Noida", "Faridabad"],
  "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi", "Belagavi"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota"],
  "Telangana": ["Hyderabad", "Warangal", "Karimnagar"],
  "Uttar Pradesh": ["Lucknow", "Noida", "Kanpur", "Agra", "Varanasi"],
  "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Siliguri"],
  "Other": ["Chandigarh", "Kochi", "Bhubaneswar", "Patna", "Other"]
};

// Default sample dealers
const DEFAULT_DEALERS = [
  {
    dealerId: "DLR-1001",
    name: "Apex Auto Services",
    state: "Maharashtra",
    city: "Pune",
    type: "Authorised Service",
    status: "Active",
    email: "apex.pune@example.com",
    source: "sample"
  },
  {
    dealerId: "DLR-1002",
    name: "Prime Fleet Solutions",
    state: "Delhi NCR",
    city: "New Delhi",
    type: "Regional Distributor",
    status: "Active",
    email: "primefleet.delhi@example.com",
    source: "sample"
  },
  {
    dealerId: "DLR-1003",
    name: "Vertex Technical Services",
    state: "Karnataka",
    city: "Bengaluru",
    type: "Independent Partner",
    status: "Active",
    email: "vertex.bengaluru@example.com",
    source: "sample"
  },
  {
    dealerId: "DLR-1004",
    name: "Nova Engineering Services",
    state: "Maharashtra",
    city: "Mumbai",
    type: "Authorised Service",
    status: "Active",
    email: "nova.mumbai@example.com",
    source: "sample"
  }
];

let dealers = [];
let savedDealers = [];
let deletedSampleIds = [];
let toastTimer = null;

// Safely escape text before putting it into HTML
function escapeHtml(text) {
  if (text === null || text === undefined) {
    return "";
  }
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Show a brief message at the bottom right
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.hidden = true;
  }, 2500);
}

// Check if a value exists inside an array
function arrayContains(list, value) {
  for (let i = 0; i < list.length; i++) {
    if (list[i] === value) {
      return true;
    }
  }
  return false;
}

// Find a dealer in an array by dealerId (case-insensitive)
function findSavedIndexById(list, dealerId) {
  const target = String(dealerId || "").toLowerCase();
  for (let i = 0; i < list.length; i++) {
    if (String(list[i].dealerId || "").toLowerCase() === target) {
      return i;
    }
  }
  return -1;
}

// Load saved dealers and merge them with default sample dealers
function loadDealers() {
  savedDealers = [];
  deletedSampleIds = [];

  try {
    const rawSaved = localStorage.getItem(STORAGE_KEY);
    if (rawSaved) {
      const parsed = JSON.parse(rawSaved);
      if (Array.isArray(parsed)) {
        savedDealers = parsed;
      }
    }
  } catch (error) {
    savedDealers = [];
  }

  try {
    const rawDeleted = localStorage.getItem(DELETED_KEY);
    if (rawDeleted) {
      const parsedDeleted = JSON.parse(rawDeleted);
      if (Array.isArray(parsedDeleted)) {
        deletedSampleIds = parsedDeleted;
      }
    }
  } catch (error) {
    deletedSampleIds = [];
  }

  // Build the combined list: keep sample dealers that were not deleted or edited
  dealers = [];
  for (let i = 0; i < DEFAULT_DEALERS.length; i++) {
    const sample = DEFAULT_DEALERS[i];
    const wasDeleted = arrayContains(deletedSampleIds, sample.dealerId);
    const wasEdited = findSavedIndexById(savedDealers, sample.dealerId) !== -1;
    if (!wasDeleted && !wasEdited) {
      dealers.push(sample);
    }
  }

  for (let i = 0; i < savedDealers.length; i++) {
    dealers.push(savedDealers[i]);
  }
}

// Save user-created, edited, and deleted dealer changes to localStorage
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedDealers));
    localStorage.setItem(DELETED_KEY, JSON.stringify(deletedSampleIds));
  } catch (error) {
    showToast("Could not save data in browser storage.");
  }
}

// Update the four summary cards at the top of the page from actual dealer data
function renderSummary() {
  let total = dealers.length;
  let active = 0;
  let pending = 0;
  let inactive = 0;

  for (let i = 0; i < dealers.length; i++) {
    if (dealers[i].status === "Active") {
      active = active + 1;
    } else if (dealers[i].status === "Pending") {
      pending = pending + 1;
    } else if (dealers[i].status === "Inactive") {
      inactive = inactive + 1;
    }
  }

  document.getElementById("totalCount").textContent = total;
  document.getElementById("activeCount").textContent = active;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("inactiveCount").textContent = inactive;
}

// Return the CSS badge class for a dealer status
function getStatusClass(status) {
  if (status === "Active") {
    return "status-active";
  }
  if (status === "Pending") {
    return "status-pending";
  }
  return "status-inactive";
}

// Return dealers matching the current search text and status filter (with original index)
function getFilteredDealerEntries() {
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedStatus = statusFilter ? statusFilter.value : "";

  const entries = [];
  for (let i = 0; i < dealers.length; i++) {
    const d = dealers[i];
    const matchesStatus = !selectedStatus || d.status === selectedStatus;

    let matchesQuery = true;
    if (query !== "") {
      const searchableText = [
        d.dealerId,
        d.name,
        d.type,
        d.city,
        d.state,
        d.email
      ].join(" ").toLowerCase();
      matchesQuery = searchableText.indexOf(query) !== -1;
    }

    if (matchesStatus && matchesQuery) {
      entries.push({ index: i, dealer: d });
    }
  }

  return entries;
}

// Display matching dealers in the HTML table
function renderDealerTable() {
  const tbody = document.getElementById("dealerTableBody");
  const filtered = getFilteredDealerEntries();

  const countLabel = document.getElementById("recordCount");
  if (countLabel) {
    countLabel.textContent = "Showing " + filtered.length + " of " + dealers.length + " records";
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No matching dealers found.</td></tr>';
    return;
  }

  let rowsHtml = "";
  for (let i = 0; i < filtered.length; i++) {
    const index = filtered[i].index;
    const d = filtered[i].dealer;
    const cityText = d.city ? d.city + ", " : "";
    const locationText = cityText + (d.state || "-");
    const badgeClass = getStatusClass(d.status);

    rowsHtml +=
      "<tr>" +
        "<td>" + escapeHtml(d.dealerId || "-") + "</td>" +
        "<td><strong>" + escapeHtml(d.name || "-") + "</strong></td>" +
        "<td>" + escapeHtml(d.type || "-") + "</td>" +
        "<td>" + escapeHtml(locationText) + "</td>" +
        "<td>" + escapeHtml(d.email || "-") + "</td>" +
        '<td><span class="status-badge ' + badgeClass + '">' + escapeHtml(d.status || "Active") + "</span></td>" +
        '<td class="actions-cell">' +
          '<button type="button" class="btn btn-secondary btn-small" onclick="viewDealer(' + index + ')">View</button>' +
          '<button type="button" class="btn btn-secondary btn-small" onclick="openDealerForm(' + index + ')">Edit</button>' +
          '<button type="button" class="btn btn-danger btn-small" onclick="deleteDealer(' + index + ')">Delete</button>' +
        "</td>" +
      "</tr>";
  }

  tbody.innerHTML = rowsHtml;
}

// Refresh both summary cards and table
function renderPage() {
  renderSummary();
  renderDealerTable();
}

// Generate a suggested sequential Dealer ID like DLR-1005
function createNextDealerId() {
  let maxNumber = 1004;

  for (let i = 0; i < dealers.length; i++) {
    const idText = String(dealers[i].dealerId || "");
    const parts = idText.split("-");
    if (parts.length === 2) {
      const num = Number(parts[1]);
      if (!isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  return "DLR-" + String(maxNumber + 1);
}

// Make sure an existing dropdown contains a saved value (for older records)
function ensureDropdownOption(selectId, value) {
  if (!value) {
    return;
  }
  const select = document.getElementById(selectId);
  for (let i = 0; i < select.options.length; i++) {
    if (select.options[i].value === value) {
      return;
    }
  }
  const option = document.createElement("option");
  option.value = value;
  option.textContent = value;
  select.appendChild(option);
}

// Fill the City dropdown options based on the selected State
function updateCityOptions(selectedCity) {
  const state = document.getElementById("dealerState").value;
  const citySelect = document.getElementById("dealerCity");
  citySelect.innerHTML = "";

  if (!state) {
    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = "Select state first";
    citySelect.appendChild(emptyOption);
    citySelect.disabled = true;
    return;
  }

  const promptOption = document.createElement("option");
  promptOption.value = "";
  promptOption.textContent = "Select city";
  citySelect.appendChild(promptOption);

  const cities = STATE_CITIES[state] || ["Other"];
  for (let i = 0; i < cities.length; i++) {
    const opt = document.createElement("option");
    opt.value = cities[i];
    opt.textContent = cities[i];
    citySelect.appendChild(opt);
  }

  citySelect.disabled = false;

  if (selectedCity) {
    ensureDropdownOption("dealerCity", selectedCity);
    citySelect.value = selectedCity;
  }
}

// Open the modal form to add a new dealer or edit an existing one
function openDealerForm(index) {
  const form = document.getElementById("dealerForm");
  form.reset();

  if (index !== null && index !== undefined) {
    const dealer = dealers[index];
    if (!dealer) {
      return;
    }

    document.getElementById("formModalTitle").textContent = "Edit Dealer";
    document.getElementById("editingIndex").value = index;

    document.getElementById("dealerId").value = dealer.dealerId || "";
    document.getElementById("dealerId").readOnly = true;
    document.getElementById("dealerName").value = dealer.name || "";

    ensureDropdownOption("dealerType", dealer.type);
    document.getElementById("dealerType").value = dealer.type || "Authorised Service";

    ensureDropdownOption("dealerStatus", dealer.status);
    document.getElementById("dealerStatus").value = dealer.status || "Active";

    ensureDropdownOption("dealerState", dealer.state);
    document.getElementById("dealerState").value = dealer.state || "";
    updateCityOptions(dealer.city || "");

    document.getElementById("dealerEmail").value = dealer.email || "";
  } else {
    document.getElementById("formModalTitle").textContent = "Add Dealer";
    document.getElementById("editingIndex").value = "";

    document.getElementById("dealerId").value = createNextDealerId();
    document.getElementById("dealerId").readOnly = false;
    document.getElementById("dealerStatus").value = "Active";
    updateCityOptions("");
  }

  document.getElementById("formModal").hidden = false;
}

function closeDealerForm() {
  document.getElementById("formModal").hidden = true;
}

// Save a new dealer or update an existing dealer when the form is submitted
function saveDealerForm(event) {
  event.preventDefault();

  const editingIndex = document.getElementById("editingIndex").value;
  const dealerId = document.getElementById("dealerId").value.trim();
  const name = document.getElementById("dealerName").value.trim();
  const type = document.getElementById("dealerType").value;
  const status = document.getElementById("dealerStatus").value;
  const state = document.getElementById("dealerState").value;
  const city = document.getElementById("dealerCity").value.trim();
  const email = document.getElementById("dealerEmail").value.trim();

  if (!dealerId || !name || !type || !state || !city || !email) {
    showToast("Please fill in all required fields.");
    return;
  }

  if (editingIndex !== "") {
    const dealer = dealers[Number(editingIndex)];
    if (!dealer) {
      return;
    }

    dealer.name = name;
    dealer.type = type;
    dealer.status = status;
    dealer.state = state;
    dealer.city = city;
    dealer.email = email;

    const savedPos = findSavedIndexById(savedDealers, dealer.dealerId);
    if (savedPos !== -1) {
      savedDealers[savedPos] = dealer;
    } else {
      savedDealers.push(dealer);
    }

    showToast("Dealer updated successfully.");
  } else {
    if (findSavedIndexById(dealers, dealerId) !== -1) {
      showToast("Dealer ID already exists. Please use a different ID.");
      return;
    }

    const newDealer = {
      dealerId: dealerId,
      name: name,
      type: type,
      status: status,
      state: state,
      city: city,
      email: email
    };

    savedDealers.push(newDealer);
    showToast("Dealer added successfully.");
  }

  saveToStorage();
  loadDealers();
  closeDealerForm();
  renderPage();
}

// Show all details for a single dealer in the View modal
function viewDealer(index) {
  const d = dealers[index];
  if (!d) {
    return;
  }

  const fields = [
    ["Dealer ID", d.dealerId],
    ["Dealer Name", d.name],
    ["Dealer Type", d.type],
    ["Status", d.status],
    ["State", d.state],
    ["City", d.city],
    ["Email Address", d.email]
  ];

  let html = '<table class="details-table">';
  for (let i = 0; i < fields.length; i++) {
    html +=
      "<tr>" +
        "<th>" + escapeHtml(fields[i][0]) + "</th>" +
        "<td>" + escapeHtml(fields[i][1] || "-") + "</td>" +
      "</tr>";
  }
  html += "</table>";

  document.getElementById("viewModalBody").innerHTML = html;
  document.getElementById("viewModal").hidden = false;
}

function closeViewModal() {
  document.getElementById("viewModal").hidden = true;
}

// Delete a dealer after asking for confirmation
function deleteDealer(index) {
  const d = dealers[index];
  if (!d) {
    return;
  }

  const confirmed = confirm("Are you sure you want to delete " + d.name + "?");
  if (!confirmed) {
    return;
  }

  // Remove from savedDealers if present
  const updatedSaved = [];
  for (let i = 0; i < savedDealers.length; i++) {
    if (String(savedDealers[i].dealerId).toLowerCase() !== String(d.dealerId).toLowerCase()) {
      updatedSaved.push(savedDealers[i]);
    }
  }
  savedDealers = updatedSaved;

  // If it was one of the default sample dealers, remember that it was deleted
  for (let i = 0; i < DEFAULT_DEALERS.length; i++) {
    if (DEFAULT_DEALERS[i].dealerId === d.dealerId && !arrayContains(deletedSampleIds, d.dealerId)) {
      deletedSampleIds.push(d.dealerId);
    }
  }

  saveToStorage();
  loadDealers();
  renderPage();
  showToast("Dealer deleted.");
}

// Connect sidebar links so they switch tabs inside the portal iframe or open directly
function setupNavigation() {
  const navLinks = document.querySelectorAll(".nav-link");
  for (let i = 0; i < navLinks.length; i++) {
    navLinks[i].addEventListener("click", function (event) {
      const targetModule = this.getAttribute("data-module");
      if (window.parent !== window && targetModule) {
        event.preventDefault();
        window.parent.postMessage({ type: "insightpro-navigate", module: targetModule }, "*");
      }
    });
  }
}

// Connect buttons, search, filters, and forms when the page finishes loading
document.addEventListener("DOMContentLoaded", function () {
  loadDealers();
  renderPage();
  setupNavigation();

  document.getElementById("addDealerBtn").addEventListener("click", function () {
    openDealerForm(null);
  });

  document.getElementById("dealerState").addEventListener("change", function () {
    updateCityOptions("");
  });

  document.getElementById("searchInput").addEventListener("input", renderDealerTable);
  document.getElementById("statusFilter").addEventListener("change", renderDealerTable);
  document.getElementById("clearFiltersBtn").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("statusFilter").value = "";
    renderDealerTable();
  });

  document.getElementById("closeFormBtn").addEventListener("click", closeDealerForm);
  document.getElementById("cancelFormBtn").addEventListener("click", closeDealerForm);
  document.getElementById("dealerForm").addEventListener("submit", saveDealerForm);

  document.getElementById("closeViewBtn").addEventListener("click", closeViewModal);
  document.getElementById("doneViewBtn").addEventListener("click", closeViewModal);
});
