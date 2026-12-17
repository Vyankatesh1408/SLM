// Storage key used in browser localStorage (kept compatible with existing data)
const STORAGE_KEY = "insightpro_customer_dashboard_v1";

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
const LEGACY_CUSTOMER_NAMES = {
  "Reliance Engines Ltd.": "XYZ Engines Ltd.",
  "Tata Motors Fleet": "LMN Motors Fleet",
  "Global Transport Ltd.": "ABC Transport Ltd.",
  "Global Transport Pvt. Ltd.": "ABC Transport Ltd."
};

// Default sample customers shown when no saved data exists yet
const DEFAULT_CUSTOMERS = [
  {
    uid: 1,
    id: "CUST-001245",
    name: "ABC Logistics Ltd.",
    industry: "Logistics",
    status: "Active",
    contact: "Rajesh Sharma",
    mobile: "+91 98201 11223",
    email: "rajesh@abclogistics.com",
    state: "Maharashtra",
    city: "Mumbai",
    dealerId: "DLR-1042",
    registrationDate: "2025-11-10"
  },
  {
    uid: 2,
    id: "CUST-001246",
    name: "ABC Transport Ltd.",
    industry: "Transport",
    status: "Active",
    contact: "Priya Nair",
    mobile: "+91 98450 33445",
    email: "priya@abctransport.com",
    state: "Karnataka",
    city: "Bengaluru",
    dealerId: "DLR-1088",
    registrationDate: "2025-11-12"
  },
  {
    uid: 3,
    id: "CUST-001247",
    name: "XYZ Engines Ltd.",
    industry: "Manufacturing",
    status: "Active",
    contact: "Karan Patel",
    mobile: "+91 98250 55667",
    email: "karan@xyzengines.com",
    state: "Gujarat",
    city: "Ahmedabad",
    dealerId: "DLR-1104",
    registrationDate: "2025-11-15"
  },
  {
    uid: 4,
    id: "CUST-001248",
    name: "LMN Motors Fleet",
    industry: "Automotive",
    status: "Pending",
    contact: "Sneha Kulkarni",
    mobile: "+91 98220 77889",
    email: "sneha@lmnmotors.com",
    state: "Maharashtra",
    city: "Pune",
    dealerId: "DLR-1129",
    registrationDate: "2025-11-18"
  }
];

let customers = [];
let savedExtraData = {};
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

// Replace any legacy company names stored in localStorage while keeping IDs and user records
function migrateCustomerNames(list) {
  let changed = false;
  for (let i = 0; i < list.length; i++) {
    const oldName = list[i].name;
    if (oldName && LEGACY_CUSTOMER_NAMES[oldName]) {
      list[i].name = LEGACY_CUSTOMER_NAMES[oldName];
      changed = true;
    }
  }
  return changed;
}

// Load saved customers from localStorage, or fall back to DEFAULT_CUSTOMERS
function loadCustomers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.customers)) {
        savedExtraData = parsed;
        customers = parsed.customers;

        // Ensure every record has a unique numeric uid for editing and deleting
        for (let i = 0; i < customers.length; i++) {
          if (!customers[i].uid || isNaN(Number(customers[i].uid))) {
            customers[i].uid = Date.now() + i;
          }
        }

        if (migrateCustomerNames(customers)) {
          saveCustomers();
        }
        return;
      }
    }
  } catch (error) {
    // Ignore invalid storage data and use defaults
  }

  customers = DEFAULT_CUSTOMERS.slice();
}

// Save the current customer list to localStorage
function saveCustomers() {
  try {
    savedExtraData.customers = customers;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedExtraData));
  } catch (error) {
    showToast("Could not save data in browser storage.");
  }
}

// Update the four summary cards at the top of the page from actual customer data
function renderSummary() {
  let total = customers.length;
  let active = 0;
  let pending = 0;
  let inactive = 0;

  for (let i = 0; i < customers.length; i++) {
    if (customers[i].status === "Active") {
      active = active + 1;
    } else if (customers[i].status === "Pending") {
      pending = pending + 1;
    } else if (customers[i].status === "Inactive") {
      inactive = inactive + 1;
    }
  }

  document.getElementById("totalCount").textContent = total;
  document.getElementById("activeCount").textContent = active;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("inactiveCount").textContent = inactive;
}

// Return the CSS badge class for a customer status
function getStatusClass(status) {
  if (status === "Active") {
    return "status-active";
  }
  if (status === "Pending") {
    return "status-pending";
  }
  return "status-inactive";
}

// Return customers matching the current search text and status filter
function getFilteredCustomers() {
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const selectedStatus = statusFilter ? statusFilter.value : "";

  const result = [];
  for (let i = 0; i < customers.length; i++) {
    const c = customers[i];
    const matchesStatus = !selectedStatus || c.status === selectedStatus;

    let matchesQuery = true;
    if (query !== "") {
      const searchableText = [
        c.id,
        c.name,
        c.industry,
        c.city,
        c.state,
        c.dealerId,
        c.email
      ].join(" ").toLowerCase();
      matchesQuery = searchableText.indexOf(query) !== -1;
    }

    if (matchesStatus && matchesQuery) {
      result.push(c);
    }
  }

  return result;
}

// Display matching customers in the HTML table
function renderCustomerTable() {
  const tbody = document.getElementById("customerTableBody");
  const filtered = getFilteredCustomers();

  const countLabel = document.getElementById("recordCount");
  if (countLabel) {
    countLabel.textContent = "Showing " + filtered.length + " of " + customers.length + " records";
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No matching customers found.</td></tr>';
    return;
  }

  let rowsHtml = "";
  for (let i = 0; i < filtered.length; i++) {
    const c = filtered[i];
    const cityText = c.city ? c.city + ", " : "";
    const locationText = cityText + (c.state || "-");
    const badgeClass = getStatusClass(c.status);

    rowsHtml +=
      "<tr>" +
        "<td>" + escapeHtml(c.id || "-") + "</td>" +
        "<td><strong>" + escapeHtml(c.name || "-") + "</strong></td>" +
        "<td>" + escapeHtml(c.industry || "-") + "</td>" +
        "<td>" + escapeHtml(locationText) + "</td>" +
        "<td>" + escapeHtml(c.dealerId || "-") + "</td>" +
        '<td><span class="status-badge ' + badgeClass + '">' + escapeHtml(c.status || "Pending") + "</span></td>" +
        '<td class="actions-cell">' +
          '<button type="button" class="btn btn-secondary btn-small" onclick="viewCustomer(' + c.uid + ')">View</button>' +
          '<button type="button" class="btn btn-secondary btn-small" onclick="openCustomerForm(' + c.uid + ')">Edit</button>' +
          '<button type="button" class="btn btn-danger btn-small" onclick="deleteCustomer(' + c.uid + ')">Delete</button>' +
        "</td>" +
      "</tr>";
  }

  tbody.innerHTML = rowsHtml;
}

// Refresh both the summary cards and the table
function renderPage() {
  renderSummary();
  renderCustomerTable();
}

// Find a customer object by its unique uid
function findCustomerByUid(uid) {
  for (let i = 0; i < customers.length; i++) {
    if (Number(customers[i].uid) === Number(uid)) {
      return customers[i];
    }
  }
  return null;
}

// Generate a new sequential Customer ID like CUST-001249
function createNextCustomerId() {
  let maxNumber = 1248;

  for (let i = 0; i < customers.length; i++) {
    const idText = String(customers[i].id || "");
    const parts = idText.split("-");
    if (parts.length === 2) {
      const num = Number(parts[1]);
      if (!isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  const nextNum = String(maxNumber + 1).padStart(6, "0");
  return "CUST-" + nextNum;
}

// Make sure an existing dropdown contains a saved value (for older records)
function ensureDropdownOption(selectId, value, labelText) {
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
  option.textContent = labelText || value;
  select.appendChild(option);
}

// Include any dealers saved in the Dealer module so relationships stay connected
function syncDealerOptions() {
  try {
    const rawDealers = localStorage.getItem("insightpro_dealers");
    if (!rawDealers) {
      return;
    }
    const savedDealers = JSON.parse(rawDealers);
    if (!Array.isArray(savedDealers)) {
      return;
    }
    for (let i = 0; i < savedDealers.length; i++) {
      const d = savedDealers[i];
      if (d && d.dealerId) {
        const label = d.name ? d.dealerId + " - " + d.name : d.dealerId;
        ensureDropdownOption("custDealerId", d.dealerId, label);
      }
    }
  } catch (error) {
    // Keep default dealer options if storage cannot be parsed
  }
}

// Fill the City dropdown options based on the selected State
function updateCityOptions(selectedCity) {
  const state = document.getElementById("custState").value;
  const citySelect = document.getElementById("custCity");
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
    ensureDropdownOption("custCity", selectedCity);
    citySelect.value = selectedCity;
  }
}

// Open the modal form either to add a new customer or edit an existing one
function openCustomerForm(uid) {
  const form = document.getElementById("customerForm");
  form.reset();
  syncDealerOptions();

  if (uid) {
    const customer = findCustomerByUid(uid);
    if (!customer) {
      return;
    }

    document.getElementById("formModalTitle").textContent = "Edit Customer";
    document.getElementById("editingUid").value = customer.uid;

    document.getElementById("custId").value = customer.id || "";
    document.getElementById("custId").readOnly = true;
    document.getElementById("custName").value = customer.name || "";

    ensureDropdownOption("custIndustry", customer.industry);
    document.getElementById("custIndustry").value = customer.industry || "";

    ensureDropdownOption("custStatus", customer.status);
    document.getElementById("custStatus").value = customer.status || "Active";

    document.getElementById("custContact").value = customer.contact || "";
    document.getElementById("custMobile").value = customer.mobile || "";
    document.getElementById("custEmail").value = customer.email || "";

    ensureDropdownOption("custState", customer.state);
    document.getElementById("custState").value = customer.state || "";
    updateCityOptions(customer.city || "");

    ensureDropdownOption("custDealerId", customer.dealerId);
    document.getElementById("custDealerId").value = customer.dealerId || "";

    document.getElementById("custDate").value = customer.registrationDate || new Date().toISOString().slice(0, 10);
  } else {
    document.getElementById("formModalTitle").textContent = "Add Customer";
    document.getElementById("editingUid").value = "";

    document.getElementById("custId").value = createNextCustomerId();
    document.getElementById("custId").readOnly = false;
    document.getElementById("custStatus").value = "Active";
    document.getElementById("custDate").value = new Date().toISOString().slice(0, 10);
    updateCityOptions("");
  }

  document.getElementById("formModal").hidden = false;
}

function closeCustomerForm() {
  document.getElementById("formModal").hidden = true;
}

// Save a new customer or update an existing customer when the form is submitted
function saveCustomerForm(event) {
  event.preventDefault();

  const editingUid = document.getElementById("editingUid").value;
  const id = document.getElementById("custId").value.trim();
  const name = document.getElementById("custName").value.trim();
  const industry = document.getElementById("custIndustry").value;
  const status = document.getElementById("custStatus").value;
  const contact = document.getElementById("custContact").value.trim();
  const mobile = document.getElementById("custMobile").value.trim();
  const email = document.getElementById("custEmail").value.trim();
  const state = document.getElementById("custState").value;
  const city = document.getElementById("custCity").value.trim();
  const dealerId = document.getElementById("custDealerId").value;
  const registrationDate = document.getElementById("custDate").value;

  if (!id || !name || !industry || !contact || !mobile || !email || !state || !city || !dealerId || !registrationDate) {
    showToast("Please fill in all required fields.");
    return;
  }

  if (editingUid) {
    const existing = findCustomerByUid(editingUid);
    if (!existing) {
      return;
    }

    existing.id = id;
    existing.name = name;
    existing.industry = industry;
    existing.status = status;
    existing.contact = contact;
    existing.mobile = mobile;
    existing.email = email;
    existing.state = state;
    existing.city = city;
    existing.dealerId = dealerId;
    existing.registrationDate = registrationDate;

    showToast("Customer updated successfully.");
  } else {
    // Check for duplicate Customer ID when adding
    for (let i = 0; i < customers.length; i++) {
      if (String(customers[i].id).toLowerCase() === id.toLowerCase()) {
        showToast("Customer ID already exists. Please use a different ID.");
        return;
      }
    }

    const newCustomer = {
      uid: Date.now(),
      id: id,
      name: name,
      industry: industry,
      status: status,
      contact: contact,
      mobile: mobile,
      email: email,
      state: state,
      city: city,
      dealerId: dealerId,
      registrationDate: registrationDate
    };

    customers.unshift(newCustomer);
    showToast("Customer added successfully.");
  }

  saveCustomers();
  closeCustomerForm();
  renderPage();
}

// Show all details for a single customer in the View modal
function viewCustomer(uid) {
  const c = findCustomerByUid(uid);
  if (!c) {
    return;
  }

  const fields = [
    ["Customer ID", c.id],
    ["Customer Name", c.name],
    ["Industry", c.industry],
    ["Status", c.status],
    ["Contact Person", c.contact],
    ["Mobile Number", c.mobile],
    ["Email Address", c.email],
    ["State", c.state],
    ["City", c.city],
    ["Assigned Dealer", c.dealerId],
    ["Registration Date", c.registrationDate]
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

// Delete a customer after asking for confirmation
function deleteCustomer(uid) {
  const c = findCustomerByUid(uid);
  if (!c) {
    return;
  }

  const confirmed = confirm("Are you sure you want to delete " + c.name + "?");
  if (!confirmed) {
    return;
  }

  const updatedList = [];
  for (let i = 0; i < customers.length; i++) {
    if (Number(customers[i].uid) !== Number(uid)) {
      updatedList.push(customers[i]);
    }
  }

  customers = updatedList;
  saveCustomers();
  renderPage();
  showToast("Customer deleted.");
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
  loadCustomers();
  renderPage();
  setupNavigation();

  document.getElementById("addCustomerBtn").addEventListener("click", function () {
    openCustomerForm(null);
  });

  document.getElementById("custState").addEventListener("change", function () {
    updateCityOptions("");
  });

  document.getElementById("searchInput").addEventListener("input", renderCustomerTable);
  document.getElementById("statusFilter").addEventListener("change", renderCustomerTable);
  document.getElementById("clearFiltersBtn").addEventListener("click", function () {
    document.getElementById("searchInput").value = "";
    document.getElementById("statusFilter").value = "";
    renderCustomerTable();
  });

  document.getElementById("closeFormBtn").addEventListener("click", closeCustomerForm);
  document.getElementById("cancelFormBtn").addEventListener("click", closeCustomerForm);
  document.getElementById("customerForm").addEventListener("submit", saveCustomerForm);

  document.getElementById("closeViewBtn").addEventListener("click", closeViewModal);
  document.getElementById("doneViewBtn").addEventListener("click", closeViewModal);
});
