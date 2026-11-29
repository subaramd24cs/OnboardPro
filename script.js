const menuToggle = document.querySelector(".menu-toggle");
const primaryNavigation = document.querySelector("#primary-navigation");

const USER_STORAGE_KEY = "onboardpro.users.v1";
const SESSION_STORAGE_KEY = "onboardpro.session.v1";
const CLIENT_STORAGE_KEY = "onboardpro.clients.v1";
const PASSWORD_ITERATIONS = 120000;
const CLIENT_STATUS_LABELS = {
  pending: "Pending",
  in_progress: "In progress",
  approved: "Approved",
  rejected: "Rejected",
};
const KYC_STATUS_LABELS = {
  not_started: "Not started",
  in_review: "In review",
  verified: "Verified",
  rejected: "Rejected",
};
const DOCUMENT_TYPE_LABELS = {
  identity_proof: "Proof of identity",
  address_proof: "Proof of address",
  business_registration: "Business registration",
};
const DOCUMENT_STATUS_LABELS = {
  not_submitted: "Not submitted",
  submitted: "Submitted",
  verified: "Verified",
  rejected: "Rejected",
};
const DEFAULT_DOCUMENT_STATUSES = Object.freeze(
  Object.fromEntries(Object.keys(DOCUMENT_TYPE_LABELS).map((type) => [type, "not_submitted"])),
);
const CLIENT_RISK_LABELS = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
};
const RISK_JURISDICTION_POINTS = { low: 0, medium: 2, high: 4 };
const RISK_CLIENT_TYPE_POINTS = {
  individual: 0,
  domestic_business: 1,
  international_business: 2,
};
const RISK_KYC_POINTS = {
  not_started: 2,
  in_review: 1,
  verified: 0,
  rejected: 3,
};
const RISK_CLIENT_TYPE_LABELS = {
  individual: "Individual",
  domestic_business: "Domestic business",
  international_business: "International business",
};
const POLICY_RECOMMENDATIONS = {
  low: [
    "Continue the standard demo onboarding review.",
    "Keep client, KYC, and document details up to date.",
  ],
  medium: [
    "Confirm the client's jurisdiction and profile details.",
    "Review any KYC or document items that are not verified.",
    "Record a Compliance review before marking onboarding complete.",
  ],
  high: [
    "Refer the case for enhanced Compliance review.",
    "Review the KYC result and each required document.",
    "Do not treat this demo score as approval or a legal decision.",
  ],
};
const ROLE_LABELS = {
  administrator: "Administrator",
  onboarding: "Onboarding staff",
  compliance: "Compliance reviewer",
};
const DEMO_ACCOUNTS = [
  {
    name: "Demo Administrator",
    email: "admin@onboardpro.demo",
    password: "DemoAdmin123!",
    role: "administrator",
  },
  {
    name: "Demo Onboarding Staff",
    email: "staff@onboardpro.demo",
    password: "DemoStaff123!",
    role: "onboarding",
  },
  {
    name: "Demo Compliance Reviewer",
    email: "reviewer@onboardpro.demo",
    password: "DemoReview123!",
    role: "compliance",
  },
];

const isStoredUser = (value) => (
  value !== null
  && typeof value === "object"
  && typeof value.id === "string"
  && value.id.length > 0
  && typeof value.name === "string"
  && typeof value.email === "string"
  && Object.hasOwn(ROLE_LABELS, value.role)
  && typeof value.salt === "string"
  && /^[a-f\d]{32}$/i.test(value.salt)
  && typeof value.passwordHash === "string"
  && /^[a-f\d]{64}$/i.test(value.passwordHash)
);

function readUsers() {
  const savedUsers = localStorage.getItem(USER_STORAGE_KEY);
  if (savedUsers === null) {
    return [];
  }

  let users;
  try {
    users = JSON.parse(savedUsers);
  } catch (error) {
    throw new Error("Saved demo accounts could not be read. Clear this demo's browser data to continue.", { cause: error });
  }

  if (!Array.isArray(users) || !users.every(isStoredUser)) {
    throw new Error("Saved demo accounts have an invalid format. Clear this demo's browser data to continue.");
  }

  return users;
}

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password, existingSalt) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Password hashing is unavailable in this browser. Run the demo from localhost or a secure website.");
  }

  const salt = existingSalt
    ? Uint8Array.from(existingSalt.match(/.{2}/g), (byte) => Number.parseInt(byte, 16))
    : globalThis.crypto.getRandomValues(new Uint8Array(16));
  const passwordKey = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PASSWORD_ITERATIONS, hash: "SHA-256" },
    passwordKey,
    256,
  );

  return { salt: bytesToHex(salt), passwordHash: bytesToHex(new Uint8Array(bits)) };
}

function createId() {
  return bytesToHex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

function writeUsers(users) {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(users));
}

function setSession(user) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
    userId: user.id,
    signedInAt: new Date().toISOString(),
  }));
}

function getCurrentUser(users) {
  const savedSession = localStorage.getItem(SESSION_STORAGE_KEY);
  if (savedSession === null) {
    return null;
  }

  let session;
  try {
    session = JSON.parse(savedSession);
  } catch (error) {
    throw new Error("Saved demo session could not be read. Sign in again after clearing this demo's browser data.", { cause: error });
  }

  if (session === null || typeof session.userId !== "string") {
    throw new Error("Saved demo session has an invalid format. Sign in again after clearing this demo's browser data.");
  }

  return users.find((user) => user.id === session.userId) ?? null;
}

function readClientRecords() {
  const savedClients = localStorage.getItem(CLIENT_STORAGE_KEY);
  if (savedClients === null) {
    return [];
  }

  let clients;
  try {
    clients = JSON.parse(savedClients);
  } catch (error) {
    throw new Error("Saved client records could not be read. Check the browser's Local Storage data.", { cause: error });
  }

  const isClientRecord = (client) => (
    client !== null
    && typeof client === "object"
    && typeof client.id === "string"
    && client.id.length > 0
    && typeof client.name === "string"
    && client.name.length > 0
    && typeof client.email === "string"
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email)
    && typeof client.company === "string"
    && Object.hasOwn(CLIENT_STATUS_LABELS, client.status)
    && Object.hasOwn(CLIENT_RISK_LABELS, client.riskLevel)
    && (client.kycStatus === undefined || Object.hasOwn(KYC_STATUS_LABELS, client.kycStatus))
    && (
      client.riskAssessment === undefined
      || (
        client.riskAssessment !== null
        && typeof client.riskAssessment === "object"
        && Object.hasOwn(RISK_JURISDICTION_POINTS, client.riskAssessment.jurisdictionRisk)
        && Object.hasOwn(RISK_CLIENT_TYPE_POINTS, client.riskAssessment.clientType)
        && Number.isInteger(client.riskAssessment.score)
        && client.riskAssessment.score >= 0
        && client.riskAssessment.score <= 12
        && Object.hasOwn(CLIENT_RISK_LABELS, client.riskAssessment.level)
        && Object.hasOwn(KYC_STATUS_LABELS, client.riskAssessment.kycStatus)
        && client.riskAssessment.documentStatuses !== null
        && typeof client.riskAssessment.documentStatuses === "object"
        && Object.keys(DOCUMENT_TYPE_LABELS).every((type) => (
          Object.hasOwn(DOCUMENT_STATUS_LABELS, client.riskAssessment.documentStatuses[type])
        ))
        && Array.isArray(client.riskAssessment.factors)
        && client.riskAssessment.factors.every((factor) => (
          factor !== null
          && typeof factor.label === "string"
          && typeof factor.detail === "string"
          && Number.isInteger(factor.points)
          && factor.points >= 0
        ))
        && typeof client.riskAssessment.assessedAt === "string"
        && !Number.isNaN(Date.parse(client.riskAssessment.assessedAt))
      )
    )
    && (
      client.documentStatuses === undefined
      || (
        client.documentStatuses !== null
        && typeof client.documentStatuses === "object"
        && Object.entries(client.documentStatuses).every(([type, status]) => (
          Object.hasOwn(DOCUMENT_TYPE_LABELS, type)
          && Object.hasOwn(DOCUMENT_STATUS_LABELS, status)
        ))
      )
    )
    && typeof client.createdAt === "string"
    && !Number.isNaN(Date.parse(client.createdAt))
    && typeof client.updatedAt === "string"
    && !Number.isNaN(Date.parse(client.updatedAt))
  );

  if (!Array.isArray(clients) || !clients.every(isClientRecord)) {
    throw new Error("Saved client records have an invalid format. The dashboard cannot calculate accurate totals.");
  }

  return clients;
}

function writeClientRecords(clients) {
  localStorage.setItem(CLIENT_STORAGE_KEY, JSON.stringify(clients));
}

function updateClientRecord(clientId, changes) {
  const clients = readClientRecords();
  const index = clients.findIndex((client) => client.id === clientId);
  if (index === -1) {
    throw new Error("That client record no longer exists. Refresh the page and try again.");
  }

  const updatedClient = {
    ...clients[index],
    ...changes,
    updatedAt: new Date().toISOString(),
  };
  clients[index] = updatedClient;
  writeClientRecords(clients);
  return updatedClient;
}

function getCurrentDocumentStatuses(client) {
  return {
    ...DEFAULT_DOCUMENT_STATUSES,
    ...(client.documentStatuses ?? {}),
  };
}

function isRiskAssessmentStale(client) {
  const assessment = client.riskAssessment;
  if (!assessment) {
    return false;
  }

  const currentKycStatus = client.kycStatus ?? "not_started";
  const currentDocumentStatuses = getCurrentDocumentStatuses(client);
  return assessment.kycStatus !== currentKycStatus
    || Object.keys(DOCUMENT_TYPE_LABELS).some(
      (type) => assessment.documentStatuses[type] !== currentDocumentStatuses[type],
    );
}

function signOut(feedback) {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    window.location.href = "index.html?signed-out=1";
  } catch (error) {
    showMessage(feedback, "Could not end the saved demo session. Check browser storage permissions.");
    console.error("Sign out failed:", error);
  }
}

async function ensureDemoAccount(email) {
  const users = readUsers();
  const account = DEMO_ACCOUNTS.find((demoAccount) => demoAccount.email === email);
  if (!account || users.some((user) => user.email === account.email)) {
    return users;
  }

  const credentials = await hashPassword(account.password);
  users.push({
    id: createId(),
    name: account.name,
    email: account.email,
    role: account.role,
    ...credentials,
  });
  writeUsers(users);
  return users;
}

function showMessage(element, message) {
  if (!element) {
    return;
  }

  element.textContent = message;
  element.hidden = false;
}

function matchesPasswordRequirements(password) {
  return password.length >= 10
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password);
}

function renderHomeAuthentication() {
  const authContent = document.querySelector("#auth-nav-content");
  if (!authContent) {
    return;
  }

  const feedback = document.querySelector("#auth-feedback");
  try {
    const users = readUsers();
    const currentUser = getCurrentUser(users);
    if (currentUser) {
      document.querySelectorAll("[data-auth-link]").forEach((link) => {
        link.hidden = true;
      });

      const label = document.createElement("span");
      label.className = "signed-in-label";
      label.textContent = `${currentUser.name} · ${ROLE_LABELS[currentUser.role]}`;

      const dashboardLink = document.createElement("a");
      dashboardLink.href = "dashboard.html";
      dashboardLink.textContent = "Dashboard";

      const signOutButton = document.createElement("button");
      signOutButton.className = "sign-out-button";
      signOutButton.type = "button";
      signOutButton.textContent = "Sign out";
      signOutButton.addEventListener("click", () => signOut(feedback));

      authContent.append(dashboardLink, label, signOutButton);
    }
  } catch (error) {
    showMessage(feedback, error instanceof Error ? error.message : "Could not read the saved demo session.");
    console.error("Could not load the saved demo session:", error);
  }

  if (new URLSearchParams(window.location.search).has("signed-out")) {
    showMessage(feedback, "You have signed out of the demo.");
  }
}

async function handleLogin(form) {
  const formData = new FormData(form);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    throw new Error("Enter both your email address and password.");
  }

  const users = await ensureDemoAccount(email);
  const user = users.find((account) => account.email === email);
  if (!user) {
    throw new Error("Email or password is incorrect.");
  }

  const credentials = await hashPassword(password, user.salt);
  if (credentials.passwordHash !== user.passwordHash) {
    throw new Error("Email or password is incorrect.");
  }

  setSession(user);
  window.location.href = "dashboard.html";
}

async function handleRegistration(form) {
  const formData = new FormData(form);
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (name.length < 2) {
    throw new Error("Enter a name with at least 2 characters.");
  }
  if (name.length > 80) {
    throw new Error("Keep the name to 80 characters or fewer.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }
  if (email.length > 254) {
    throw new Error("Keep the email address to 254 characters or fewer.");
  }
  if (!Object.hasOwn(ROLE_LABELS, role) || role === "administrator") {
    throw new Error("Choose one of the available demo roles.");
  }
  if (!matchesPasswordRequirements(password)) {
    throw new Error("Use at least 10 characters with an uppercase letter, a lowercase letter, and a number.");
  }
  if (password !== confirmPassword) {
    throw new Error("The passwords do not match.");
  }

  const users = readUsers();
  if (
    users.some((user) => user.email === email)
    || DEMO_ACCOUNTS.some((account) => account.email === email)
  ) {
    throw new Error("An account with this email already exists in this browser.");
  }

  const credentials = await hashPassword(password);
  const user = { id: createId(), name, email, role, ...credentials };
  users.push(user);
  writeUsers(users);
  setSession(user);
  window.location.href = "dashboard.html";
}

function initializeAuthenticationForm() {
  const form = document.querySelector("[data-auth-form]");
  if (!form) {
    return;
  }

  const message = form.querySelector("[data-form-message]");
  const submitButton = form.querySelector('button[type="submit"]');
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.hidden = true;
    submitButton.disabled = true;
    const originalButtonLabel = submitButton.textContent;
    submitButton.textContent = form.dataset.authForm === "login"
      ? "Signing in..."
      : "Creating account...";

    try {
      if (form.dataset.authForm === "login") {
        await handleLogin(form);
      } else {
        await handleRegistration(form);
      }
    } catch (error) {
      const userMessage = error instanceof Error
        ? error.message
        : "An unexpected error occurred. Check browser storage and try again.";
      showMessage(message, userMessage);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonLabel;
    }
  });
}

function initializeDashboard() {
  const dashboard = document.querySelector("[data-dashboard-page]");
  if (!dashboard) {
    return;
  }

  const feedback = document.querySelector("#dashboard-feedback");
  const signOutButton = document.querySelector("[data-sign-out]");
  signOutButton.addEventListener("click", () => signOut(feedback));

  try {
    const user = getCurrentUser(readUsers());
    if (!user) {
      window.location.replace("login.html");
      return;
    }

    document.querySelector("#welcome-message").textContent = `Welcome back, ${user.name}.`;
    document.querySelector("#role-badge").textContent = ROLE_LABELS[user.role];
    document.querySelector("#role-navigation-link").textContent = {
      administrator: "Administration",
      onboarding: "Onboarding queue",
      compliance: "Compliance review",
    }[user.role];
    if (user.role === "onboarding") {
      document.querySelector("#dashboard-kyc-link").textContent = "KYC review (read-only)";
      document.querySelector("#dashboard-documents-link").textContent = "Documents (read-only)";
      document.querySelector("#dashboard-risk-link").textContent = "Risk assessment (read-only)";
    } else if (user.role === "compliance") {
      document.querySelector("#dashboard-clients-link").textContent = "Clients (read-only)";
    }

    const roleWorkspace = {
      administrator: {
        kicker: "ADMINISTRATION",
        title: "Administrator overview",
        description: "Review platform-wide onboarding totals. Management controls are not part of this demo module.",
      },
      onboarding: {
        kicker: "CLIENT ONBOARDING",
        title: "Onboarding workspace",
        description: "Manage client records and review their onboarding progress.",
      },
      compliance: {
        kicker: "COMPLIANCE REVIEW",
        title: "Compliance workspace",
        description: "Review KYC, documents, and assessment results for demo clients.",
      },
    }[user.role];
    document.querySelector("#role-workspace-kicker").textContent = roleWorkspace.kicker;
    document.querySelector("#role-workspace-title").textContent = roleWorkspace.title;
    document.querySelector("#role-workspace-description").textContent = roleWorkspace.description;

    const clients = readClientRecords();
    const needsReview = clients.filter(
      (client) => client.status === "pending" || client.status === "in_progress",
    ).length;
    const completed = clients.filter((client) => client.status === "approved").length;
    const highRisk = clients.filter(
      (client) => client.riskLevel === "high" && !isRiskAssessmentStale(client),
    ).length;

    document.querySelector("#stat-total").textContent = String(clients.length);
    document.querySelector("#stat-review").textContent = String(needsReview);
    document.querySelector("#stat-completed").textContent = String(completed);
    document.querySelector("#stat-high-risk").textContent = String(highRisk);
    document.querySelector("#dashboard-empty-state").hidden = clients.length > 0;
  } catch (error) {
    showMessage(
      feedback,
      error instanceof Error ? error.message : "The dashboard could not read saved account or client data.",
    );
    console.error("The dashboard could not load:", error);
  }
}

function createClientCard(client, canManage) {
  const card = document.createElement("article");
  card.className = "client-card";

  const heading = document.createElement("div");
  heading.className = "client-card-heading";

  const identity = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = client.name;
  const email = document.createElement("p");
  email.className = "client-email";
  email.textContent = client.email;
  identity.append(name, email);

  const company = document.createElement("p");
  company.className = "client-company";
  company.textContent = client.company || "Company not provided";
  heading.append(identity, company);

  const badges = document.createElement("div");
  badges.className = "client-badges";
  const statusBadge = document.createElement("span");
  statusBadge.className = `client-badge status-${client.status}`;
  statusBadge.textContent = CLIENT_STATUS_LABELS[client.status];
  const riskBadge = document.createElement("span");
  riskBadge.className = `client-badge risk-${client.riskLevel}`;
  riskBadge.textContent = CLIENT_RISK_LABELS[client.riskLevel];
  badges.append(statusBadge, riskBadge);

  card.append(heading, badges);
  if (canManage) {
    const actions = document.createElement("div");
    actions.className = "client-card-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "client-action-button";
    editButton.dataset.clientAction = "edit";
    editButton.dataset.clientId = client.id;
    editButton.textContent = "Edit";

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "client-action-button delete-client-button";
    deleteButton.dataset.clientAction = "delete";
    deleteButton.dataset.clientId = client.id;
    deleteButton.textContent = "Delete";

    actions.append(editButton, deleteButton);
    card.append(actions);
  }

  return card;
}

function renderClientList(clients, canManage) {
  const query = document.querySelector("#client-search").value.trim().toLowerCase();
  const statusFilter = document.querySelector("#status-filter").value;
  const riskFilter = document.querySelector("#risk-filter").value;
  const visibleClients = clients.filter((client) => {
    const matchesQuery = [client.name, client.email, client.company]
      .some((value) => value.toLowerCase().includes(query));
    const matchesStatus = statusFilter === "all" || client.status === statusFilter;
    const matchesRisk = riskFilter === "all" || client.riskLevel === riskFilter;
    return matchesQuery && matchesStatus && matchesRisk;
  });

  const clientList = document.querySelector("#client-list");
  clientList.replaceChildren(...visibleClients.map((client) => createClientCard(client, canManage)));

  const visibleCount = visibleClients.length;
  const totalCount = clients.length;
  document.querySelector("#records-count").textContent = (
    `Showing ${visibleCount} of ${totalCount} ${totalCount === 1 ? "client" : "clients"}`
  );

  const emptyState = document.querySelector("#client-empty-state");
  if (totalCount === 0) {
    emptyState.textContent = "No client records yet. Add a client to start the directory.";
    emptyState.hidden = false;
  } else if (visibleCount === 0) {
    emptyState.textContent = "No clients match these search terms and filters.";
    emptyState.hidden = false;
  } else {
    emptyState.hidden = true;
  }
}

function initializeClientsPage() {
  const page = document.querySelector("[data-clients-page]");
  if (!page) {
    return;
  }

  const feedback = document.querySelector("#client-feedback");
  const formMessage = document.querySelector("#client-form-message");
  const form = document.querySelector("#client-form");
  const clientList = document.querySelector("#client-list");
  const signOutButton = document.querySelector("[data-sign-out]");
  signOutButton.addEventListener("click", () => signOut(feedback));

  let user;
  try {
    user = getCurrentUser(readUsers());
  } catch (error) {
    showMessage(
      feedback,
      error instanceof Error ? error.message : "Could not read the saved demo session.",
    );
    console.error("Could not load client management:", error);
    return;
  }

  if (!user) {
    window.location.replace("login.html");
    return;
  }

  const canManage = user.role === "administrator" || user.role === "onboarding";
  document.querySelector("#clients-role-badge").textContent = ROLE_LABELS[user.role];
  if (user.role === "onboarding") {
    document.querySelector("#clients-kyc-navigation-link").textContent = "KYC review (read-only)";
    document.querySelector("#clients-documents-navigation-link").textContent = "Documents (read-only)";
    document.querySelector("#clients-risk-navigation-link").textContent = "Risk assessment (read-only)";
  } else if (user.role === "compliance") {
    document.querySelector("#clients-navigation-link").textContent = "Clients (read-only)";
  }
  if (!canManage) {
    document.querySelector("#clients-navigation-link").textContent = "Clients (read only)";
    document.querySelector("#client-form-panel").hidden = true;
    document.querySelector("#read-only-note").hidden = false;
  }

  const formTitle = document.querySelector("#client-form-title");
  const saveButton = document.querySelector("#save-client");
  const cancelButton = document.querySelector("#cancel-edit");
  const clearEditMode = () => {
    form.reset();
    delete form.dataset.editingId;
    formTitle.textContent = "Add a client";
    saveButton.textContent = "Save client";
    cancelButton.hidden = true;
    formMessage.hidden = true;
  };

  const refreshList = () => {
    try {
      renderClientList(readClientRecords(), canManage);
    } catch (error) {
      clientList.replaceChildren();
      document.querySelector("#records-count").textContent = "Client records could not be displayed.";
      document.querySelector("#client-empty-state").hidden = true;
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not read saved client records.",
      );
      console.error("Could not read client records:", error);
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    formMessage.hidden = true;

    try {
      if (!canManage) {
        throw new Error("This demo role can view client records but cannot change them.");
      }

      const formData = new FormData(form);
      const name = String(formData.get("name") ?? "").trim();
      const email = String(formData.get("email") ?? "").trim().toLowerCase();
      const company = String(formData.get("company") ?? "").trim();
      const status = String(formData.get("status") ?? "");
      const riskLevel = String(formData.get("riskLevel") ?? "");

      if (name.length < 2 || name.length > 100) {
        throw new Error("Enter a client name between 2 and 100 characters.");
      }
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Enter a valid client email address (254 characters or fewer).");
      }
      if (company.length > 100) {
        throw new Error("Keep the company name to 100 characters or fewer.");
      }
      if (!Object.hasOwn(CLIENT_STATUS_LABELS, status)) {
        throw new Error("Choose a valid onboarding status.");
      }
      if (!Object.hasOwn(CLIENT_RISK_LABELS, riskLevel)) {
        throw new Error("Choose a valid risk level.");
      }

      const clients = readClientRecords();
      const editingId = form.dataset.editingId;
      const duplicateEmail = clients.some(
        (client) => client.email === email && client.id !== editingId,
      );
      if (duplicateEmail) {
        throw new Error("A client with this email address already exists.");
      }

      const currentClient = clients.find((client) => client.id === editingId);
      const timestamp = new Date().toISOString();
      const updatedClient = {
        ...(currentClient ?? {}),
        id: currentClient?.id ?? createId(),
        name,
        email,
        company,
        status,
        riskLevel,
        riskAssessment: currentClient?.riskLevel === riskLevel
          ? currentClient?.riskAssessment
          : undefined,
        kycStatus: currentClient?.kycStatus ?? "not_started",
        documentStatuses: currentClient?.documentStatuses ?? { ...DEFAULT_DOCUMENT_STATUSES },
        createdAt: currentClient?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };
      const updatedClients = currentClient
        ? clients.map((client) => client.id === editingId ? updatedClient : client)
        : [...clients, updatedClient];

      writeClientRecords(updatedClients);
      clearEditMode();
      refreshList();
      showMessage(feedback, currentClient ? "Client record updated." : "Client added.");
    } catch (error) {
      showMessage(
        formMessage,
        error instanceof Error ? error.message : "Could not save this client record.",
      );
    }
  });

  cancelButton.addEventListener("click", clearEditMode);
  document.querySelector("#client-search").addEventListener("input", refreshList);
  document.querySelector("#status-filter").addEventListener("change", refreshList);
  document.querySelector("#risk-filter").addEventListener("change", refreshList);
  document.querySelector("#clear-filters").addEventListener("click", () => {
    document.querySelector("#client-search").value = "";
    document.querySelector("#status-filter").value = "all";
    document.querySelector("#risk-filter").value = "all";
    refreshList();
  });

  clientList.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const actionButton = event.target.closest("[data-client-action]");
    if (!actionButton) {
      return;
    }

    try {
      if (!canManage) {
        throw new Error("This demo role can view client records but cannot change them.");
      }

      const clients = readClientRecords();
      const client = clients.find((record) => record.id === actionButton.dataset.clientId);
      if (!client) {
        throw new Error("That client record no longer exists. Refresh the list and try again.");
      }

      if (actionButton.dataset.clientAction === "edit") {
        form.dataset.editingId = client.id;
        form.querySelector("#client-name").value = client.name;
        form.querySelector("#client-email").value = client.email;
        form.querySelector("#client-company").value = client.company;
        form.querySelector("#client-status").value = client.status;
        form.querySelector("#client-risk").value = client.riskLevel;
        formTitle.textContent = "Edit client";
        saveButton.textContent = "Save changes";
        cancelButton.hidden = false;
        formMessage.hidden = true;
        form.querySelector("#client-name").focus();
        return;
      }

      if (actionButton.dataset.clientAction === "delete") {
        const confirmed = window.confirm(`Delete the client record for ${client.name}?`);
        if (!confirmed) {
          return;
        }

        writeClientRecords(clients.filter((record) => record.id !== client.id));
        if (form.dataset.editingId === client.id) {
          clearEditMode();
        }
        refreshList();
        showMessage(feedback, `${client.name} was deleted.`);
      }
    } catch (error) {
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not update this client record.",
      );
      console.error("Could not update a client record:", error);
    }
  });

  refreshList();
}

function getReviewPageUser(feedback) {
  try {
    const user = getCurrentUser(readUsers());
    if (!user) {
      window.location.replace("login.html");
      return null;
    }

    return user;
  } catch (error) {
    showMessage(
      feedback,
      error instanceof Error ? error.message : "Could not read the saved demo session.",
    );
    console.error("Could not load review page:", error);
    return null;
  }
}

function createReviewStatusSelect({
  value,
  options,
  label,
  dataAttributes,
  disabled,
}) {
  const field = document.createElement("label");
  field.className = "review-status-control";

  const fieldLabel = document.createElement("span");
  fieldLabel.textContent = label;

  const select = document.createElement("select");
  select.className = "review-status-select";
  select.setAttribute("aria-label", label);
  select.disabled = disabled;
  for (const [optionValue, optionLabel] of Object.entries(options)) {
    const option = document.createElement("option");
    option.value = optionValue;
    option.textContent = optionLabel;
    option.selected = optionValue === value;
    select.append(option);
  }

  for (const [attribute, attributeValue] of Object.entries(dataAttributes)) {
    select.dataset[attribute] = attributeValue;
  }
  field.append(fieldLabel, select);
  return field;
}

function createKycCard(client, canReview) {
  const card = document.createElement("article");
  card.className = "kyc-card";

  const heading = document.createElement("div");
  heading.className = "review-client-heading";
  const identity = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = client.name;
  const email = document.createElement("p");
  email.textContent = client.email;
  identity.append(name, email);

  const risk = document.createElement("span");
  risk.className = `client-badge risk-${client.riskLevel}`;
  risk.textContent = CLIENT_RISK_LABELS[client.riskLevel];
  heading.append(identity, risk);

  const status = createReviewStatusSelect({
    value: client.kycStatus ?? "not_started",
    options: KYC_STATUS_LABELS,
    label: `KYC status for ${client.name}`,
    dataAttributes: { kycClientId: client.id },
    disabled: !canReview,
  });
  card.append(heading, status);
  return card;
}

function renderKycList(clients, canReview) {
  const query = document.querySelector("#kyc-search").value.trim().toLowerCase();
  const visibleClients = clients.filter(
    (client) => `${client.name} ${client.email}`.toLowerCase().includes(query),
  );
  document.querySelector("#kyc-list").replaceChildren(
    ...visibleClients.map((client) => createKycCard(client, canReview)),
  );
  document.querySelector("#kyc-record-count").textContent = (
    `Showing ${visibleClients.length} of ${clients.length} ${clients.length === 1 ? "client" : "clients"}`
  );

  const emptyState = document.querySelector("#kyc-empty-state");
  if (clients.length === 0) {
    emptyState.textContent = "No client records yet. Add a client before tracking KYC progress.";
    emptyState.hidden = false;
  } else if (visibleClients.length === 0) {
    emptyState.textContent = "No clients match this search.";
    emptyState.hidden = false;
  } else {
    emptyState.hidden = true;
  }
}

function initializeKycPage() {
  const page = document.querySelector("[data-kyc-page]");
  if (!page) {
    return;
  }

  const feedback = document.querySelector("#kyc-feedback");
  document.querySelector("[data-sign-out]").addEventListener("click", () => signOut(feedback));
  const user = getReviewPageUser(feedback);
  if (!user) {
    return;
  }

  const canReview = user.role === "administrator" || user.role === "compliance";
  document.querySelector("#kyc-role-badge").textContent = ROLE_LABELS[user.role];
  if (user.role === "onboarding") {
    document.querySelector("#kyc-navigation-link").textContent = "KYC review (read-only)";
    document.querySelector("#kyc-documents-navigation-link").textContent = "Documents (read-only)";
    document.querySelector("#kyc-risk-navigation-link").textContent = "Risk assessment (read-only)";
  } else if (user.role === "compliance") {
    document.querySelector("#kyc-clients-navigation-link").textContent = "Clients (read-only)";
  }
  document.querySelector("#kyc-read-only-note").hidden = canReview;

  const refreshList = () => {
    try {
      renderKycList(readClientRecords(), canReview);
    } catch (error) {
      document.querySelector("#kyc-list").replaceChildren();
      document.querySelector("#kyc-record-count").textContent = "Client records could not be displayed.";
      document.querySelector("#kyc-empty-state").hidden = true;
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not read client verification records.",
      );
      console.error("Could not read KYC records:", error);
    }
  };

  document.querySelector("#kyc-search").addEventListener("input", refreshList);
  document.querySelector("#kyc-list").addEventListener("change", (event) => {
    if (!(event.target instanceof HTMLSelectElement) || !event.target.dataset.kycClientId) {
      return;
    }

    try {
      if (!canReview) {
        throw new Error("This demo role can view KYC statuses but cannot change them.");
      }

      const { kycClientId } = event.target.dataset;
      const { value } = event.target;
      if (!Object.hasOwn(KYC_STATUS_LABELS, value)) {
        throw new Error("Choose a valid KYC status.");
      }

      updateClientRecord(kycClientId, { kycStatus: value });
      refreshList();
      showMessage(feedback, "KYC status updated.");
    } catch (error) {
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not update this KYC status.",
      );
      console.error("Could not update KYC status:", error);
    }
  });

  refreshList();
}

function createDocumentClientCard(client, canReview) {
  const card = document.createElement("article");
  card.className = "document-client-card";

  const heading = document.createElement("div");
  heading.className = "document-client-heading";
  const identity = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = client.name;
  const email = document.createElement("p");
  email.textContent = client.email;
  identity.append(name, email);

  const statuses = {
    ...DEFAULT_DOCUMENT_STATUSES,
    ...(client.documentStatuses ?? {}),
  };
  const verifiedCount = Object.values(statuses).filter((status) => status === "verified").length;
  const summary = document.createElement("span");
  summary.className = "document-summary";
  summary.textContent = `${verifiedCount} of ${Object.keys(DOCUMENT_TYPE_LABELS).length} verified`;
  heading.append(identity, summary);

  const documentList = document.createElement("div");
  documentList.className = "document-status-list";
  for (const [type, typeLabel] of Object.entries(DOCUMENT_TYPE_LABELS)) {
    const field = createReviewStatusSelect({
      value: statuses[type],
      options: DOCUMENT_STATUS_LABELS,
      label: `${typeLabel} status for ${client.name}`,
      dataAttributes: {
        documentClientId: client.id,
        documentType: type,
      },
      disabled: !canReview,
    });
    field.classList.add("document-status-item");
    documentList.append(field);
  }

  card.append(heading, documentList);
  return card;
}

function renderDocumentList(clients, canReview) {
  const query = document.querySelector("#documents-search").value.trim().toLowerCase();
  const visibleClients = clients.filter(
    (client) => `${client.name} ${client.email}`.toLowerCase().includes(query),
  );
  document.querySelector("#document-client-list").replaceChildren(
    ...visibleClients.map((client) => createDocumentClientCard(client, canReview)),
  );
  document.querySelector("#documents-record-count").textContent = (
    `Showing ${visibleClients.length} of ${clients.length} ${clients.length === 1 ? "client" : "clients"}`
  );

  const emptyState = document.querySelector("#documents-empty-state");
  if (clients.length === 0) {
    emptyState.textContent = "No client records yet. Add a client before tracking required documents.";
    emptyState.hidden = false;
  } else if (visibleClients.length === 0) {
    emptyState.textContent = "No clients match this search.";
    emptyState.hidden = false;
  } else {
    emptyState.hidden = true;
  }
}

function initializeDocumentsPage() {
  const page = document.querySelector("[data-documents-page]");
  if (!page) {
    return;
  }

  const feedback = document.querySelector("#documents-feedback");
  document.querySelector("[data-sign-out]").addEventListener("click", () => signOut(feedback));
  const user = getReviewPageUser(feedback);
  if (!user) {
    return;
  }

  const canReview = user.role === "administrator" || user.role === "compliance";
  document.querySelector("#documents-role-badge").textContent = ROLE_LABELS[user.role];
  if (user.role === "onboarding") {
    document.querySelector("#documents-kyc-navigation-link").textContent = "KYC review (read-only)";
    document.querySelector("#documents-navigation-link").textContent = "Documents (read-only)";
    document.querySelector("#documents-risk-navigation-link").textContent = "Risk assessment (read-only)";
  } else if (user.role === "compliance") {
    document.querySelector("#documents-clients-navigation-link").textContent = "Clients (read-only)";
  }
  document.querySelector("#documents-read-only-note").hidden = canReview;

  const refreshList = () => {
    try {
      renderDocumentList(readClientRecords(), canReview);
    } catch (error) {
      document.querySelector("#document-client-list").replaceChildren();
      document.querySelector("#documents-record-count").textContent = "Client records could not be displayed.";
      document.querySelector("#documents-empty-state").hidden = true;
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not read client document records.",
      );
      console.error("Could not read document records:", error);
    }
  };

  document.querySelector("#documents-search").addEventListener("input", refreshList);
  document.querySelector("#document-client-list").addEventListener("change", (event) => {
    if (!(event.target instanceof HTMLSelectElement) || !event.target.dataset.documentClientId) {
      return;
    }

    try {
      if (!canReview) {
        throw new Error("This demo role can view document statuses but cannot change them.");
      }

      const { documentClientId, documentType } = event.target.dataset;
      const { value } = event.target;
      if (
        !Object.hasOwn(DOCUMENT_TYPE_LABELS, documentType)
        || !Object.hasOwn(DOCUMENT_STATUS_LABELS, value)
      ) {
        throw new Error("Choose a valid document type and status.");
      }

      const client = readClientRecords().find((record) => record.id === documentClientId);
      if (!client) {
        throw new Error("That client record no longer exists. Refresh the page and try again.");
      }

      updateClientRecord(documentClientId, {
        documentStatuses: {
          ...DEFAULT_DOCUMENT_STATUSES,
          ...(client.documentStatuses ?? {}),
          [documentType]: value,
        },
      });
      refreshList();
      showMessage(feedback, `${DOCUMENT_TYPE_LABELS[documentType]} status updated.`);
    } catch (error) {
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not update this document status.",
      );
      console.error("Could not update document status:", error);
    }
  });

  refreshList();
}

function scoreClientRisk(client, jurisdictionRisk, clientType) {
  if (
    !Object.hasOwn(RISK_JURISDICTION_POINTS, jurisdictionRisk)
    || !Object.hasOwn(RISK_CLIENT_TYPE_POINTS, clientType)
  ) {
    throw new Error("Choose a valid jurisdiction risk and client profile.");
  }

  const kycStatus = client.kycStatus ?? "not_started";
  const documentStatuses = {
    ...DEFAULT_DOCUMENT_STATUSES,
    ...(client.documentStatuses ?? {}),
  };
  const unverifiedDocuments = Object.values(documentStatuses)
    .filter((status) => status !== "verified").length;
  const factors = [
    {
      label: "Jurisdiction",
      detail: `${jurisdictionRisk} risk`,
      points: RISK_JURISDICTION_POINTS[jurisdictionRisk],
    },
    {
      label: "Client profile",
      detail: RISK_CLIENT_TYPE_LABELS[clientType],
      points: RISK_CLIENT_TYPE_POINTS[clientType],
    },
    {
      label: "KYC status",
      detail: KYC_STATUS_LABELS[kycStatus],
      points: RISK_KYC_POINTS[kycStatus],
    },
    {
      label: "Documents to verify",
      detail: `${unverifiedDocuments} not verified`,
      points: unverifiedDocuments,
    },
  ];
  const score = factors.reduce((total, factor) => total + factor.points, 0);
  const level = score <= 3 ? "low" : score <= 7 ? "medium" : "high";

  return { score, level, factors, unverifiedDocuments };
}

function renderRiskResult(client) {
  const result = document.querySelector("#risk-result");
  if (!client?.riskAssessment) {
    result.hidden = true;
    return;
  }

  const assessment = client.riskAssessment;
  const badge = document.querySelector("#risk-result-level");
  const isStale = isRiskAssessmentStale(client);
  document.querySelector("#risk-result-client").textContent = client.name;
  badge.className = isStale
    ? "risk-result-badge risk-stale"
    : `risk-result-badge risk-${assessment.level}`;
  badge.textContent = isStale ? "Reassessment needed" : CLIENT_RISK_LABELS[assessment.level];
  document.querySelector("#risk-result-score").textContent = String(assessment.score);
  document.querySelector("#risk-result-date").textContent = isStale
    ? `Inputs changed since ${new Date(assessment.assessedAt).toLocaleString()}. Recalculate this score.`
    : `Assessed ${new Date(assessment.assessedAt).toLocaleString()}`;
  document.querySelector("#risk-factor-list").replaceChildren(
    ...assessment.factors.map((factor) => {
      const item = document.createElement("li");
      const description = document.createElement("span");
      description.textContent = `${factor.label}: ${factor.detail}`;
      const points = document.createElement("strong");
      points.textContent = `${factor.points} pts`;
      item.append(description, points);
      return item;
    }),
  );
  result.hidden = false;
}

function renderAssessmentList(clients) {
  const assessmentList = document.querySelector("#assessment-list");
  assessmentList.replaceChildren(...clients.map((client) => {
    const row = document.createElement("article");
    row.className = "assessment-row";

    const identity = document.createElement("div");
    identity.className = "assessment-client";
    const name = document.createElement("h3");
    name.textContent = client.name;
    const email = document.createElement("p");
    email.textContent = client.email;
    identity.append(name, email);

    const outcome = document.createElement("div");
    outcome.className = "assessment-outcome";
    if (client.riskAssessment) {
      const isStale = isRiskAssessmentStale(client);
      const badge = document.createElement("span");
      badge.className = isStale ? "client-badge risk-stale" : `client-badge risk-${client.riskAssessment.level}`;
      badge.textContent = isStale ? "Reassessment needed" : CLIENT_RISK_LABELS[client.riskAssessment.level];
      const score = document.createElement("strong");
      score.textContent = `${client.riskAssessment.score} / 12 points`;
      const assessedDate = document.createElement("span");
      assessedDate.textContent = new Date(client.riskAssessment.assessedAt).toLocaleDateString();
      outcome.append(badge, score, assessedDate);
    } else {
      const status = document.createElement("span");
      status.className = "risk-unassessed";
      status.textContent = "Not assessed";
      outcome.append(status);
    }

    row.append(identity, outcome);
    return row;
  }));
  document.querySelector("#assessment-count").textContent = (
    `${clients.filter((client) => client.riskAssessment && !isRiskAssessmentStale(client)).length} current assessments; `
    + `${clients.filter(isRiskAssessmentStale).length} need reassessment; ${clients.length} total clients`
  );
  document.querySelector("#assessment-empty-state").hidden = clients.length > 0;
}

function initializeRiskPage() {
  const page = document.querySelector("[data-risk-page]");
  if (!page) {
    return;
  }

  const feedback = document.querySelector("#risk-feedback");
  document.querySelector("[data-sign-out]").addEventListener("click", () => signOut(feedback));
  const user = getReviewPageUser(feedback);
  if (!user) {
    return;
  }

  const canAssess = user.role === "administrator" || user.role === "compliance";
  const clientSelect = document.querySelector("#risk-client");
  const jurisdictionSelect = document.querySelector("#jurisdiction-risk");
  const clientTypeSelect = document.querySelector("#risk-client-type");
  const submitButton = document.querySelector("#calculate-risk");
  document.querySelector("#risk-role-badge").textContent = ROLE_LABELS[user.role];
  document.querySelector("#risk-read-only-note").hidden = canAssess;
  if (user.role === "onboarding") {
    document.querySelector("#risk-clients-navigation-link").textContent = "Clients";
    document.querySelector("#risk-navigation-link").textContent = "Risk assessment (read-only)";
  } else if (user.role === "compliance") {
    document.querySelector("#risk-clients-navigation-link").textContent = "Clients (read-only)";
  }
  jurisdictionSelect.disabled = !canAssess;
  clientTypeSelect.disabled = !canAssess;
  submitButton.disabled = !canAssess;

  const refreshList = (clients) => {
    const selectedClientId = clientSelect.value;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a client";
    clientSelect.replaceChildren(placeholder);

    for (const client of clients) {
      const option = document.createElement("option");
      option.value = client.id;
      option.textContent = client.name;
      clientSelect.append(option);
    }

    if (clients.some((client) => client.id === selectedClientId)) {
      clientSelect.value = selectedClientId;
    } else if (clients.length > 0) {
      clientSelect.value = clients[0].id;
    }
    clientSelect.disabled = clients.length === 0;
    submitButton.disabled = !canAssess || clients.length === 0;

    const selectedClient = clients.find((client) => client.id === clientSelect.value);
    jurisdictionSelect.value = selectedClient?.riskAssessment?.jurisdictionRisk ?? "low";
    clientTypeSelect.value = selectedClient?.riskAssessment?.clientType ?? "individual";
    renderRiskResult(selectedClient);
    renderAssessmentList(clients);
  };

  const loadClients = () => {
    try {
      refreshList(readClientRecords());
    } catch (error) {
      document.querySelector("#assessment-list").replaceChildren();
      document.querySelector("#assessment-count").textContent = "Client assessments could not be displayed.";
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not read client assessments.",
      );
      console.error("Could not read risk assessment data:", error);
    }
  };

  clientSelect.addEventListener("change", () => {
    try {
      const client = readClientRecords().find((record) => record.id === clientSelect.value);
      jurisdictionSelect.value = client?.riskAssessment?.jurisdictionRisk ?? "low";
      clientTypeSelect.value = client?.riskAssessment?.clientType ?? "individual";
      renderRiskResult(client);
    } catch (error) {
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not load this client's assessment.",
      );
    }
  });

  document.querySelector("#risk-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formMessage = document.querySelector("#risk-form-message");
    formMessage.hidden = true;

    try {
      if (!canAssess) {
        throw new Error("This demo role can view assessments but cannot calculate scores.");
      }

      const clientId = clientSelect.value;
      const jurisdictionRisk = jurisdictionSelect.value;
      const clientType = clientTypeSelect.value;
      const client = readClientRecords().find((record) => record.id === clientId);
      if (!client) {
        throw new Error("Select an existing client before calculating a score.");
      }

      const calculation = scoreClientRisk(client, jurisdictionRisk, clientType);
      const assessment = {
        jurisdictionRisk,
        clientType,
        score: calculation.score,
        level: calculation.level,
        factors: calculation.factors,
        kycStatus: client.kycStatus ?? "not_started",
        documentStatuses: getCurrentDocumentStatuses(client),
        assessedAt: new Date().toISOString(),
      };
      updateClientRecord(clientId, {
        riskLevel: calculation.level,
        riskAssessment: assessment,
      });
      loadClients();
      showMessage(feedback, `${client.name} received a ${CLIENT_RISK_LABELS[calculation.level]} demo score.`);
    } catch (error) {
      showMessage(
        formMessage,
        error instanceof Error ? error.message : "Could not calculate this demo assessment.",
      );
    }
  });

  loadClients();
}

function createPolicyCard(client) {
  const card = document.createElement("article");
  card.className = "policy-card";

  const heading = document.createElement("div");
  heading.className = "policy-card-heading";
  const identity = document.createElement("div");
  const name = document.createElement("h3");
  name.textContent = client.name;
  const email = document.createElement("p");
  email.textContent = client.email;
  identity.append(name, email);
  heading.append(identity);

  if (!client.riskAssessment) {
    const unassessed = document.createElement("p");
    unassessed.className = "policy-unassessed";
    unassessed.textContent = "Run a demo risk assessment to see recommendations for this client.";
    card.append(heading, unassessed);
    return card;
  }

  const { level, score } = client.riskAssessment;
  const isStale = isRiskAssessmentStale(client);
  const scoreGroup = document.createElement("div");
  scoreGroup.className = "policy-score";
  const badge = document.createElement("span");
  badge.className = isStale ? "client-badge risk-stale" : `client-badge risk-${level}`;
  badge.textContent = isStale ? "Reassessment needed" : CLIENT_RISK_LABELS[level];
  const scoreLabel = document.createElement("strong");
  scoreLabel.textContent = `${score} / 12 points`;
  scoreGroup.append(badge, scoreLabel);
  heading.append(scoreGroup);

  if (isStale) {
    const staleMessage = document.createElement("p");
    staleMessage.className = "policy-unassessed";
    staleMessage.textContent = "KYC or document statuses changed after this score. Reassess the client before using recommendations.";
    card.append(heading, staleMessage);
    return card;
  }

  const recommendations = document.createElement("ul");
  recommendations.className = "policy-recommendations";
  for (const recommendation of POLICY_RECOMMENDATIONS[level]) {
    const item = document.createElement("li");
    item.textContent = recommendation;
    recommendations.append(item);
  }

  card.append(heading, recommendations);
  return card;
}

function initializePoliciesPage() {
  const page = document.querySelector("[data-policies-page]");
  if (!page) {
    return;
  }

  const feedback = document.querySelector("#policies-feedback");
  document.querySelector("[data-sign-out]").addEventListener("click", () => signOut(feedback));
  const user = getReviewPageUser(feedback);
  if (!user) {
    return;
  }

  document.querySelector("#policies-role-badge").textContent = ROLE_LABELS[user.role];
  if (user.role === "onboarding") {
    document.querySelector("#policies-risk-navigation-link").textContent = "Risk assessment (read-only)";
  } else if (user.role === "compliance") {
    document.querySelector("#policies-clients-navigation-link").textContent = "Clients (read-only)";
  }

  const refreshList = () => {
    try {
      const clients = readClientRecords();
      const query = document.querySelector("#policy-search").value.trim().toLowerCase();
      const riskFilter = document.querySelector("#policy-risk-filter").value;
      const visibleClients = clients.filter((client) => {
        const matchesSearch = `${client.name} ${client.email}`.toLowerCase().includes(query);
        const assessmentLevel = !client.riskAssessment
          ? "not_assessed"
          : isRiskAssessmentStale(client) ? "needs_reassessment" : client.riskAssessment.level;
        const matchesRisk = riskFilter === "all" || assessmentLevel === riskFilter;
        return matchesSearch && matchesRisk;
      });

      document.querySelector("#policy-list").replaceChildren(
        ...visibleClients.map((client) => createPolicyCard(client)),
      );
      document.querySelector("#policy-count").textContent = (
        `Showing ${visibleClients.length} of ${clients.length} ${clients.length === 1 ? "client" : "clients"}`
      );

      const emptyState = document.querySelector("#policy-empty-state");
      if (clients.length === 0) {
        emptyState.textContent = "No client records yet. Add a client to see recommendations here.";
        emptyState.hidden = false;
      } else if (visibleClients.length === 0) {
        emptyState.textContent = "No clients match this search and assessment filter.";
        emptyState.hidden = false;
      } else {
        emptyState.hidden = true;
      }
    } catch (error) {
      document.querySelector("#policy-list").replaceChildren();
      document.querySelector("#policy-count").textContent = "Recommendations could not be displayed.";
      document.querySelector("#policy-empty-state").hidden = true;
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not read saved policy recommendation data.",
      );
      console.error("Could not read policy data:", error);
    }
  };

  document.querySelector("#policy-search").addEventListener("input", refreshList);
  document.querySelector("#policy-risk-filter").addEventListener("change", refreshList);
  refreshList();
}

function createReportTableRow(label, value) {
  const row = document.createElement("tr");
  const heading = document.createElement("th");
  heading.scope = "row";
  heading.textContent = label;
  const count = document.createElement("td");
  count.textContent = String(value);
  row.append(heading, count);
  return row;
}

function renderReportTable(tableBodyId, entries) {
  document.querySelector(`#${tableBodyId}`).replaceChildren(
    ...entries.map(([label, value]) => createReportTableRow(label, value)),
  );
}

function initializeReportsPage() {
  const page = document.querySelector("[data-reports-page]");
  if (!page) {
    return;
  }

  const feedback = document.querySelector("#reports-feedback");
  const exportButton = document.querySelector("#export-clients-csv");
  document.querySelector("[data-sign-out]").addEventListener("click", () => signOut(feedback));
  const user = getReviewPageUser(feedback);
  if (!user) {
    return;
  }

  document.querySelector("#reports-role-badge").textContent = ROLE_LABELS[user.role];
  if (user.role === "onboarding") {
    document.querySelector("#reports-risk-navigation-link").textContent = "Risk assessment (read-only)";
  } else if (user.role === "compliance") {
    document.querySelector("#reports-clients-navigation-link").textContent = "Clients (read-only)";
  }

  const clearReport = () => {
    for (const id of [
      "#report-total-clients",
      "#report-needs-review",
      "#report-completed",
      "#report-high-risk",
    ]) {
      document.querySelector(id).textContent = "—";
    }
    for (const id of [
      "report-onboarding-rows",
      "report-kyc-rows",
      "report-risk-rows",
      "report-document-rows",
    ]) {
      document.querySelector(`#${id}`).replaceChildren();
    }
    document.querySelector("#report-generated-at").textContent = "Report could not be refreshed.";
  };

  const refreshReport = () => {
    try {
      const clients = readClientRecords();
      const currentAssessments = clients.filter(
        (client) => client.riskAssessment && !isRiskAssessmentStale(client),
      );
      const countStatus = (status) => clients.filter((client) => client.status === status).length;
      const countKycStatus = (status) => clients.filter(
        (client) => (client.kycStatus ?? "not_started") === status,
      ).length;

      document.querySelector("#report-total-clients").textContent = String(clients.length);
      document.querySelector("#report-needs-review").textContent = String(
        countStatus("pending") + countStatus("in_progress"),
      );
      document.querySelector("#report-completed").textContent = String(countStatus("approved"));
      document.querySelector("#report-high-risk").textContent = String(
        clients.filter((client) => client.riskLevel === "high" && !isRiskAssessmentStale(client)).length,
      );

      renderReportTable(
        "report-onboarding-rows",
        Object.entries(CLIENT_STATUS_LABELS).map(([status, label]) => [label, countStatus(status)]),
      );
      renderReportTable(
        "report-kyc-rows",
        Object.entries(KYC_STATUS_LABELS).map(([status, label]) => [label, countKycStatus(status)]),
      );
      renderReportTable("report-risk-rows", [
        ["Low risk", currentAssessments.filter((client) => client.riskAssessment.level === "low").length],
        ["Medium risk", currentAssessments.filter((client) => client.riskAssessment.level === "medium").length],
        ["High risk", currentAssessments.filter((client) => client.riskAssessment.level === "high").length],
        ["Needs reassessment", clients.filter(isRiskAssessmentStale).length],
        ["Not assessed", clients.filter((client) => !client.riskAssessment).length],
      ]);
      renderReportTable(
        "report-document-rows",
        Object.entries(DOCUMENT_TYPE_LABELS).map(([type, label]) => [
          label,
          `${clients.filter((client) => getCurrentDocumentStatuses(client)[type] === "verified").length} of ${clients.length}`,
        ]),
      );

      document.querySelector("#report-generated-at").textContent = (
        `Report refreshed ${new Date().toLocaleString()}.`
      );
      exportButton.disabled = false;
      feedback.hidden = true;
    } catch (error) {
      clearReport();
      exportButton.disabled = true;
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not read the saved client report data.",
      );
      console.error("Could not refresh the report:", error);
    }
  };

  const exportCsv = () => {
    try {
      if (typeof URL.createObjectURL !== "function") {
        throw new Error("CSV downloads are not supported by this browser.");
      }

      const clients = readClientRecords();
      const headers = [
        "client_id",
        "client_name",
        "email",
        "company",
        "onboarding_status",
        "risk_level",
        "kyc_status",
        "identity_proof_status",
        "address_proof_status",
        "business_registration_status",
        "risk_assessment_state",
        "risk_assessment_score",
        "risk_assessment_level",
        "risk_jurisdiction",
        "client_profile",
        "assessed_at",
        "created_at",
        "updated_at",
      ];
      const rows = clients.map((client) => {
        const assessment = client.riskAssessment;
        const assessmentState = !assessment
          ? "not_assessed"
          : isRiskAssessmentStale(client) ? "needs_reassessment" : "current";
        const documentStatuses = getCurrentDocumentStatuses(client);
        return [
          client.id,
          client.name,
          client.email,
          client.company,
          CLIENT_STATUS_LABELS[client.status],
          CLIENT_RISK_LABELS[client.riskLevel],
          KYC_STATUS_LABELS[client.kycStatus ?? "not_started"],
          DOCUMENT_STATUS_LABELS[documentStatuses.identity_proof],
          DOCUMENT_STATUS_LABELS[documentStatuses.address_proof],
          DOCUMENT_STATUS_LABELS[documentStatuses.business_registration],
          assessmentState,
          assessment?.score ?? "",
          assessment ? CLIENT_RISK_LABELS[assessment.level] : "",
          assessment?.jurisdictionRisk ?? "",
          assessment ? RISK_CLIENT_TYPE_LABELS[assessment.clientType] : "",
          assessment?.assessedAt ?? "",
          client.createdAt,
          client.updatedAt,
        ];
      });
      const escapeCsvField = (value) => {
        const field = String(value ?? "");
        const safeField = /^[\t\r\n ]*[=+\-@]/.test(field) ? `'${field}` : field;
        return `"${safeField.replace(/"/g, '""')}"`;
      };
      const csv = [headers, ...rows]
        .map((row) => row.map(escapeCsvField).join(","))
        .join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const objectUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");
      downloadLink.href = objectUrl;
      downloadLink.download = `onboardpro-client-report-${new Date().toISOString().slice(0, 10)}.csv`;
      downloadLink.hidden = true;
      document.body.append(downloadLink);
      try {
        downloadLink.click();
      } finally {
        downloadLink.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
      showMessage(
        feedback,
        `CSV export started for ${clients.length} ${clients.length === 1 ? "client" : "clients"}.`,
      );
    } catch (error) {
      showMessage(
        feedback,
        error instanceof Error ? error.message : "Could not export client records as CSV.",
      );
      console.error("Could not export client report data:", error);
    }
  };

  document.querySelector("#refresh-report").addEventListener("click", refreshReport);
  exportButton.addEventListener("click", exportCsv);
  refreshReport();
}

if (menuToggle && primaryNavigation) {
  const closeMenu = () => {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
    primaryNavigation.classList.remove("is-open");
  };

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute(
      "aria-label",
      isExpanded ? "Open navigation menu" : "Close navigation menu",
    );
    primaryNavigation.classList.toggle("is-open", !isExpanded);
  });

  primaryNavigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
      menuToggle.focus();
    }
  });
}

renderHomeAuthentication();
initializeAuthenticationForm();
initializeDashboard();
initializeClientsPage();
initializeKycPage();
initializeDocumentsPage();
initializeRiskPage();
initializePoliciesPage();
initializeReportsPage();