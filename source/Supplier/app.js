// Storage keys used in browser localStorage (kept compatible with existing saved suppliers)
const STORAGE_KEY = "insightpro_suppliers";
const DELETED_KEY = "insightpro_suppliers_deleted";

// City options grouped by state
const STATE_CITIES = {
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Nashik", "Thane", "Kolhapur"],
  "Karnataka": ["Bengaluru", "Mysuru", "Mangaluru", "Hubballi", "Belagavi"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem"],
  "Delhi NCR": ["New Delhi", "Delhi", "Gurugram", "Noida", "Faridabad"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur", "Kota"],
  "Telangana": ["Hyderabad", "Warangal", "Karimnagar"],
  "Uttar Pradesh": ["Lucknow", "Noida", "Kanpur", "Agra", "Varanasi"],
  "West Bengal": ["Kolkata", "Howrah", "Durgapur", "Siliguri"],
  "Other": ["Chandigarh", "Kochi", "Bhubaneswar", "Patna", "Other"]
};

// Mapping for migrating any old real company names in existing localStorage data
const LEGACY_SUPPLIER_NAMES = {
  "Bosch Limited": { name: "MetroTech Components", email: "vendor.metrotech@example.com", oldEmail: "vendor.bosch@example.com" },
  "Mahle Power": { name: "Sterling Power Systems", email: "orders.sterling@example.com", oldEmail: "orders.mahle@example.com" },
  "Fleetguard Services": { name: "ShieldLine Services", email: "support.shieldline@example.com", oldEmail: "support.fleetguard@example.com" },
  "Cummins India": { name: "Vanguard Engines Pvt. Ltd.", email: "sales.vanguard@example.com", oldEmail: "sales.cummins@example.com" },
  "ZF India": { name: "Delta Drive Parts", email: "contact.deltadrive@example.com", oldEmail: "contact.zf@example.com" }
};

// Default sample suppliers (stored directly in JS so the page works offline without fetch)
const DEFAULT_SUPPLIERS = [
  {
    supplierId: "SUP-1001",
    name: "MetroTech Components",
    category: "Parts & Components",
    state: "Maharashtra",
    city: "Pune",
    email: "vendor.metrotech@example.com",
    contactPerson: "Amit Shah",
    phone: "+91 98765 10001",
    status: "Active"
  },
  {
    supplierId: "SUP-1002",
    name: "Sterling Power Systems",
    category: "Raw Materials",
    state: "Maharashtra",
    city: "Mumbai",
    email: "orders.sterling@example.com",
    contactPerson: "Neha Patil",
    phone: "+91 98765 10002",
    status: "Active"
  },
  {
    supplierId: "SUP-1003",
    name: "ShieldLine Services",
    category: "Services",
    state: "Karnataka",
    city: "Bengaluru",
    email: "support.shieldline@example.com",
    contactPerson: "Rahul Rao",
    phone: "+91 98765 10003",
    status: "Active"
  },
  {
    supplierId: "SUP-1004",
    name: "Vanguard Engines Pvt. Ltd.",
    category: "Equipment",
    state: "Maharashtra",
    city: "Pune",
    email: "sales.vanguard@example.com",
    contactPerson: "Kiran Deshmukh",
    phone: "+91 98765 10004",
    status: "Active"
  },
  {
    supplierId: "SUP-1005",
    name: "Delta Drive Parts",
    category: "Parts & Components",
    state: "Tamil Nadu",
    city: "Chennai",
    email: "contact.deltadrive@example.com",
    contactPerson: "Priya Iyer",
    phone: "+91 98765 10005",
    status: "Pending Approval"
  }
];

let suppliers = [];
let savedSuppliers = [];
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

// Find a supplier in an array by supplierId (case-insensitive)
function findIndexById(list, supplierId) {
  const target = String(supplierId || "").toLowerCase();
  for (let i = 0; i < list.length; i++) {
    if (String(list[i].supplierId || "").toLowerCase() === target) {
      return i;
    }
  }
  return -1;
}

// Replace any legacy supplier company names in existing localStorage records
function migrateSupplierNames(list) {
  let changed = false;
  for (let i = 0; i < list.length; i++) {
    const oldName = list[i].name;
    const mapping = oldName ? LEGACY_SUPPLIER_NAMES[oldName] : null;
    if (mapping) {
      list[i].name = mapping.name;
      if (list[i].email === mapping.oldEmail) {
        list[i].email = mapping.email;
      }
      changed = true;
    }
  }
  return changed;
}

// Load saved suppliers and merge them with default sample suppliers
function loadSuppliers() {
  savedSuppliers = [];
  deletedSampleIds = [];

  try {
    const rawSaved = localStorage.getItem(STORAGE_KEY);
    if (rawSaved) {
      const parsed = JSON.parse(rawSaved);
      if (Array.isArray(parsed)) {
        savedSuppliers = parsed;
      }
    }
  } catch (error) {
    savedSuppliers = [];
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

  if (migrateSupplierNames(savedSuppliers)) {
    saveToStorage();
  }

  // Build combined list: keep sample suppliers that were not deleted or edited
  suppliers = [];
  for (let i = 0; i < DEFAULT_SUPPLIERS.length; i++) {
    const sample = DEFAULT_SUPPLIERS[i];
    const wasDeleted = arrayContains(deletedSampleIds, sample.supplierId);
    const wasEdited = findIndexById(savedSuppliers, sample.supplierId) !== -1;
    if (!wasDeleted && !wasEdited) {
      suppliers.push(sample);
    }
  }

  for (let i = 0; i < savedSuppliers.length; i++) {
    suppliers.push(savedSuppliers[i]);
  }
}

// Save user-created, edited, and deleted supplier changes to localStorage
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSuppliers));
    localStorage.setItem(DELETED_KEY, JSON.stringify(deletedSampleIds));
  } catch (error) {
    showToast("Could not save data in browser storage.");
  }
}

// Update the four summary cards at the top of the page from actual supplier data
function renderSummary() {
  let total = suppliers.length;
  let active = 0;
  let pending = 0;
  let inactive = 0;

  for (let i = 0; i < suppliers.length; i++) {
    if (suppliers[i].status === "Active") {
      active = active + 1;
    } else if (suppliers[i].status === "Pending Approval") {
      pending = pending + 1;
    } else if (suppliers[i].status === "Inactive") {
      inactive = inactive + 1;
    }
  }

  document.getElementById("totalCount").textContent = total;
  document.getElementById("activeCount").textContent = active;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("inactiveCount").textContent = inactive;
}

// Return the CSS badge class for a supplier status
function getStatusClass(status) {
  if (status === "Active") {
    return "status-active";
  }
  if (status === "Pending Approval") {
    return "status-pending";
  }
  return "status-inactive";
}

// Return suppliers matching the current search text and status filter (with original index)
function getFilteredSupplierEntries() {
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedStatus = statusFilter ? statusFilter.value : "";

  const entries = [];
  for (let i = 0; i < suppliers.length; i++) {
    const s = suppliers[i];
    const matchesStatus = !selectedStatus || s.status === selectedStatus;

    let matchesQuery = true;
    if (query !== "") {
      const searchableText = [
        s.supplierId,
        s.name,
        s.category,
        s.city,
        s.state,
        s.email
      ].join(" ").toLowerCase();
      matchesQuery = searchableText.indexOf(query) !== -1;
    }

    if (matchesStatus && matchesQuery) {
      entries.push({ index: i, supplier: s });
    }
  }

  return entries;
}

// Display matching suppliers in the HTML table
function renderSupplierTable() {
  const tbody = document.getElementById("supplierTableBody");
  const filtered = getFilteredSupplierEntries();

  const countLabel = document.getElementById("recordCount");
  if (countLabel) {
    countLabel.textContent = "Showing " + filtered.length + " of " + suppliers.length + " records";
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No matching suppliers found.</td></tr>';
    return;
  }

  let rowsHtml = "";
  for (let i = 0; i < filtered.length; i++) {
    const index = filtered[i].index;
    const s = filtered[i].supplier;
    const cityText = s.city ? s.city + ", " : "";
    const locationText = cityText + (s.state || "-");
    const badgeClass = getStatusClass(s.status);

    rowsHtml +=
      "<tr>" +
        "<td>" + escapeHtml(s.supplierId || "-") + "</td>" +
        "<td><strong>" + escapeHtml(s.name || "-") + "</strong></td>" +
        "<td>" + escapeHtml(s.category || "-") + "</td>" +
        "<td>" + escapeHtml(locationText) + "</td>" +
        "<td>" + escapeHtml(s.email || "-") + "</td>" +
        '<td><span class="status-badge ' + badgeClass + '">' + escapeHtml(s.status || "Pending Approval") + "</span></td>" +
        '<td class="actions-cell">' +
          '<button type="button" class="btn btn-secondary btn-small" onclick="viewSupplier(' + index + ')">View</button>' +
          '<button type="button" class="btn btn-secondary btn-small" onclick="openSupplierForm(' + index + ')">Edit</button>' +
          '<button type="button" class="btn btn-danger btn-small" onclick="deleteSupplier(' + index + ')">Delete</button>' +
        "</td>" +
      "</tr>";
  }

  tbody.innerHTML = rowsHtml;
}

// Refresh both summary cards and table
function renderPage() {
  renderSummary();
  renderSupplierTable();
}

// Generate a suggested sequential Supplier ID like SUP-1006
function createNextSupplierId() {
  let maxNumber = 1005;

  for (let i = 0; i < suppliers.length; i++) {
    const idText = String(suppliers[i].supplierId || "");
    const parts = idText.split("-");
    if (parts.length === 2) {
      const num = Number(parts[1]);
      if (!isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  return "SUP-" + String(maxNumber + 1);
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
  const state = document.getElementById("supplierState").value;
  const citySelect = document.getElementById("supplierCity");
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
    ensureDropdownOption("supplierCity", selectedCity);
    citySelect.value = selectedCity;
  }
}

// Open the modal form to add a new supplier or edit an existing one
function openSupplierForm(index) {
  const form = document.getElementById("supplierForm");
  form.reset();

  if (index !== null && index !== undefined) {
    const supplier = suppliers[index];
    if (!supplier) {
      return;
    }

    document.getElementById("formModalTitle").textContent = "Edit Supplier";
    document.getElementById("editingIndex").value = index;

    document.getElementById("supplierId").value = supplier.supplierId || "";
    document.getElementById("supplierId").readOnly = true;
    document.getElementById("supplierName").value = supplier.name || "";

    ensureDropdownOption("supplierCategory", supplier.category);
    document.getElementById("supplierCategory").value = supplier.category || "";

    ensureDropdownOption("supplierStatus", supplier.status);
    document.getElementById("supplierStatus").value = supplier.status || "Pending Approval";

    ensureDropdownOption("supplierState", supplier.state);
    document.getElementById("supplierState").value = supplier.state || "";
    updateCityOptions(supplier.city || "");

    document.getElementById("supplierContact").value = supplier.contactPerson || "";
    document.getElementById("supplierPhone").value = supplier.phone || "";
    document.getElementById("supplierEmail").value = supplier.email || "";
  } else {
    document.getElementById("formModalTitle").textContent = "Add Supplier";
    document.getElementById("editingIndex").value = "";

    document.getElementById("supplierId").value = createNextSupplierId();
    document.getElementById("supplierId").readOnly = false;
    document.getElementById("supplierStatus").value = "Pending Approval";
    updateCityOptions("");
  }

  document.getElementById("formModal").hidden = false;
}

function closeSupplierForm() {
  document.getElementById("formModal").hidden = true;
}

// Save a new supplier or update an existing supplier when the form is submitted
function saveSupplierForm(event) {
  event.preventDefault();

  const editingIndex = document.getElementById("editingIndex").value;
  const supplierId = document.getElementById("supplierId").value.trim();
  const name = document.getElementById("supplierName").value.trim();
  const category = document.getElementById("supplierCategory").value;
  const status = document.getElementById("supplierStatus").value;
  const state = document.getElementById("supplierState").value;
  const city = document.getElementById("supplierCity").value.trim();
  const contactPerson = document.getElementById("supplierContact").value.trim();
  const phone = document.getElementById("supplierPhone").value.trim();
  const email = document.getElementById("supplierEmail").value.trim();

  if (!supplierId || !name || !category || !state || !city || !email) {
    showToast("Please fill in all required fields.");
    return;
  }

  if (editingIndex !== "") {
    const supplier = suppliers[Number(editingIndex)];
    if (!supplier) {
      return;
    }

    supplier.name = name;
    supplier.category = category;
    supplier.status = status;
    supplier.state = state;
    supplier.city = city;
    supplier.contactPerson = contactPerson;
    supplier.phone = phone;
    supplier.email = email;

    const savedPos = findIndexById(savedSuppliers, supplier.supplierId);
    if (savedPos !== -1) {
      savedSuppliers[savedPos] = supplier;
    } else {
      savedSuppliers.push(supplier);
    }

    showToast("Supplier updated successfully.");
  } else {
    if (findIndexById(suppliers, supplierId) !== -1) {
      showToast("Supplier ID already exists. Please use a different ID.");
      return;
    }

    const newSupplier = {
      supplierId: supplierId,
      name: name,
      category: category,
      status: status,
      state: state,
      city: city,
      contactPerson: contactPerson,
      phone: phone,
      email: email
    };

    savedSuppliers.push(newSupplier);
    showToast("Supplier added successfully.");
  }

  saveToStorage();
  loadSuppliers();
  closeSupplierForm();
  renderPage();
}

// Show all details for a single supplier in the View modal
function viewSupplier(index) {
  const s = suppliers[index];
  if (!s) {
    return;
  }

  const fields = [
    ["Supplier ID", s.supplierId],
    ["Supplier Name", s.name],
    ["Category", s.category],
    ["Status", s.status],
    ["State", s.state],
    ["City", s.city],
    ["Contact Person", s.contactPerson],
    ["Phone Number", s.phone],
    ["Email Address", s.email]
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

// Delete a supplier after asking for confirmation
function deleteSupplier(index) {
  const s = suppliers[index];
  if (!s) {
    return;
  }

  const confirmed = confirm("Are you sure you want to delete " + s.name + "?");
  if (!confirmed) {
    return;
  }

  // Remove from savedSuppliers if present
  const updatedSaved = [];
  for (let i = 0; i < savedSuppliers.length; i++) {
    if (String(savedSuppliers[i].supplierId).toLowerCase() !== String(s.supplierId).toLowerCase()) {
      updatedSaved.push(savedSuppliers[i]);
    }
  }
  savedSuppliers = updatedSaved;

  // If it was one of the default sample suppliers, remember that it was deleted
  for (let i = 0; i < DEFAULT_SUPPLIERS.length; i++) {
    if (DEFAULT_SUPPLIERS[i].supplierId === s.supplierId && !arrayContains(deletedSampleIds, s.supplierId)) {
      deletedSampleIds.push(s.supplierId);
    }
  }

  saveToStorage();
  loadSuppliers();
  renderPage();
  showToast("Supplier deleted.");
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
  loadSuppliers();
  renderPage();
  setupNavigation();

  document.getElementById("addSupplierBtn").addEventListener("click", function () {
    openSupplierForm(null);
  });

  document.getElementById("supplierState").addEventListener("change", function () {
    updateCityOptions("");
  });

  document.getElementById("searchInput").addEventListener("input", renderSupplierTable);
  document.getElementById("statusFilter").addEventListener("change", renderSupplierTable);
  document.getElementById("clearFiltersBtn").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("statusFilter").value = "";
    renderSupplierTable();
  });

  document.getElementById("closeFormBtn").addEventListener("click", closeSupplierForm);
  document.getElementById("cancelFormBtn").addEventListener("click", closeSupplierForm);
  document.getElementById("supplierForm").addEventListener("submit", saveSupplierForm);

  document.getElementById("closeViewBtn").addEventListener("click", closeViewModal);
  document.getElementById("doneViewBtn").addEventListener("click", closeViewModal);
});
