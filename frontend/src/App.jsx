import React, { useEffect, useMemo, useState } from 'react';

// Base URL is read from the .env file (VITE_API_BASE_URL).
// Copy .env.example → .env and set the correct host/port there.
const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001').replace(/\/$/, '');

const RESOURCES = [
  'Oncology Patient Dataset',
  'Diabetes Analysis Dataset',
  'Cardiology Results Dataset',
  'Neurology Biomarker Dataset',
  'Immunotherapy Trial Dataset',
  'Oncology Pipeline',
  'Diabetes Reporting Dashboard',
  'Cardiology Submission Report',
  'Neurology Analysis Pipeline',
  'Immunotherapy Dashboard',
];

const ACTIONS = ['read', 'write', 'run', 'export', 'approve'];
const STUDIES = ['STUDY001', 'STUDY002', 'STUDY003', 'STUDY004', 'STUDY005'];

const ACCESS_REQUIRED = ['Resource', 'Requested Action', 'Justification'];
const INCIDENT_REQUIRED = ['Affected User', 'Short Description', 'Description'];

let accessCounter = 0;
let incidentCounter = 4001000;

function genUserId() { return 'U' + String(Math.floor(100 + Math.random() * 900)); }
function genIncidentNum() { incidentCounter += 1; return `INC${incidentCounter}`; }
function genAccessId() { accessCounter += 1; return `AR-${String(accessCounter).padStart(4, '0')}`; }

function statusClass(status) {
  const v = String(status || '').toLowerCase();
  if (v.includes('approved') || v.includes('resolved') || v.includes('closed')) return 'badge success';
  if (v.includes('rejected')) return 'badge danger';
  return 'badge warning';
}

/* relative + absolute date cell  e.g.  "4d ago / Apr 23, 2026, 03:00 PM" */
function formatCreatedOn(ts) {
  if (!ts) return null;
  const date = typeof ts === 'string' ? new Date(ts) : ts;
  if (isNaN(date)) return { relative: '-', absolute: ts };
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffH = Math.floor(diffMs / 3600000);
  const diffD = Math.floor(diffMs / 86400000);
  const relative = diffMins < 1 ? 'just now'
    : diffMins < 60 ? `${diffMins}m ago`
      : diffH < 24 ? `${diffH}h ago`
        : `${diffD}d ago`;
  const absolute = date.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
  return { relative, absolute };
}

function CreatedOnCell({ ts }) {
  const f = formatCreatedOn(ts);
  if (!f) return <span className="dimText">—</span>;
  return (
    <div className="createdOnCell">
      <span className="createdRelative">{f.relative}</span>
      <span className="createdAbsolute">{f.absolute}</span>
    </div>
  );
}

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const message = data?.detail || data?.message || text || `API error ${response.status}`;
    throw new Error(Array.isArray(message) ? message.map((m) => m.msg || JSON.stringify(m)).join(', ') : message);
  }
  return data;
}

/* ─── TOP BAR ─────────────────────────────────────────── */
function TopBar({ goHome }) {
  const nav = ['All Applications', 'Identity & Access', 'Security', 'Computer & Peripherals',
    'Office 365', 'Cloud', 'Server', 'Storage & Network', 'Procure-to-Pay', 'Home'];
  return (
    <>
      <header className="topbar">
        {/* Left — logo + title */}
        <div className="topbarLeft">
          <button className="logoWrap" onClick={goHome} title="Home">
            {/* <img src="/zs-logo.svg" alt="ZS" className="zsLogo"
              onError={(e) => { e.currentTarget.style.display = 'none'; }} /> */}
          </button>
          <span className="employeeCenter">Employee Center</span>
        </div>

        {/* Centre — search */}
        <div className="topbarSearch">
          <svg className="searchIcon" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="8.5" cy="8.5" r="5.5" stroke="#aaa" strokeWidth="1.6" />
            <path d="M13 13l3.5 3.5" stroke="#aaa" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input className="searchInput" type="text" placeholder="Search…" />
        </div>

        {/* Right — quick links + avatar */}
        <div className="topbarRight">
          <button className="topbarLink">Self-Service</button>
          <span className="topbarDivider">|</span>
          <button className="topbarLink">Password Reset</button>
          <span className="topbarDivider">|</span>
          <button className="topbarLink">My Assets</button>
          <div className="profile">
            <span className="avatar">SK</span>
          </div>
        </div>
      </header>
      <nav className="navBar">
        {nav.map((item, idx) =>
          <button key={item} className={idx === 0 ? 'navItem active' : 'navItem'}>
            {item} <span>⌄</span>
          </button>)}
      </nav>
    </>
  );
}


/* ─── FIELD WRAPPER ───────────────────────────────────── */
function Field({ label, required, children }) {
  return (
    <div className="field">
      <label>{required && <span className="required">* </span>}{label}</label>
      {children}
    </div>
  );
}

function SectionHeading({ title }) {
  return (
    <div className="sectionHeading">
      <span className="sectionTitle">{title}</span>
    </div>
  );
}

/* ─── CHOICE PAGE ─────────────────────────────────────── */
function ChoicePage({ onSelect, goAccess, goIncident, goDashboard, goHome }) {
  return (
    <div className="page"><TopBar goHome={goHome} />
      <main className="choiceMain">
        <section className="choiceCard">
          <h1>What does the user want to raise?</h1>
          <p>Please select one option to continue with the request form.</p>
          <div className="choiceGrid">
            <button className="choiceButton" onClick={() => onSelect('access')}>
              <strong>Access Request</strong>
              <span>Raise a request for application, system, or user access.</span>
            </button>
            <button className="choiceButton" onClick={() => onSelect('incident')}>
              <strong>Create an Incident</strong>
              <span>Report an issue, error, outage, or service interruption.</span>
            </button>
          </div>
          <div className="choiceLinks">
            <button className="linkCard linkCardDark" onClick={goAccess}>
              <span className="linkCardTitle">Open Requests</span>
              <span className="linkCardSub">Open incidents raised by you</span>
            </button>
            <button className="linkCard linkCardOrange" onClick={goIncident}>
              <span className="linkCardTitle">Open Incidents</span>
              <span className="linkCardSub">Open service requests raised by you</span>
            </button>
            <button className="secondary" onClick={goDashboard}>My Requests</button>
          </div>
        </section>
      </main>
    </div>
  );
}

/* ─── ACCESS REQUEST FORM ─────────────────────────────── */
function AccessRequestForm({ onBack, onSubmit, goHome }) {
  const [resource, setResource] = useState('');
  const [action, setAction] = useState('');
  const [justification, setJustification] = useState('');
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!resource) e.resource = 'Please select a resource.';
    if (!action) e.action = 'Please select a requested action.';
    if (!justification.trim()) e.justification = 'Please provide a justification.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit({ resource, action, justification });
  };

  return (
    <div className="page"><TopBar goHome={goHome} />
      <main className="formMain">
        <button className="backBtn" onClick={onBack}>← Back</button>
        <div className="formLayout">
          <section className="formCard">
            <div className="formHeader">
              <div>
                <h1>User Access Request</h1>
                <p className="formSubtitle">Submitting a new access request to a resource</p>
              </div>
            </div>
            <div className="formBody">
              <p className="requiredNote"><span className="required">*</span> Indicates required field</p>

              <SectionHeading title="RESOURCE & ACCESS" />

              <Field label="Resource" required>
                <select value={resource} onChange={(e) => setResource(e.target.value)}
                  className={errors.resource ? 'inputError' : ''}>
                  <option value="">— Select a resource —</option>
                  {RESOURCES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                {errors.resource && <span className="fieldError">{errors.resource}</span>}
              </Field>

              <Field label="Requested Action" required>
                <select value={action} onChange={(e) => setAction(e.target.value)}
                  className={errors.action ? 'inputError' : ''}>
                  <option value="">— Select an action —</option>
                  {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                {errors.action && <span className="fieldError">{errors.action}</span>}
              </Field>



              <SectionHeading title="JUSTIFICATION" />

              <Field label="Justification" required>
                <textarea rows={5} placeholder="Business reason for requesting access"
                  value={justification} onChange={(e) => setJustification(e.target.value)}
                  className={errors.justification ? 'inputError' : ''} />
                {errors.justification && <span className="fieldError">{errors.justification}</span>}
              </Field>
            </div>
          </section>

          <aside className="submitPanel">
            <button className="submitBtn" onClick={handleSubmit}>SUBMIT</button>
            <div className="requiredCard">
              <h3>Required Fields</h3>
              <div className="line" />
              {ACCESS_REQUIRED.map((f, i) =>
                <span key={f} className={i % 2 === 1 ? 'tag dark' : 'tag'}>{f}</span>)}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

/* ─── INCIDENT FORM ───────────────────────────────────── */
function IncidentForm({ onBack, onSubmit, goHome }) {
  const [affectedUser, setAffectedUser] = useState('Sachin');
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!affectedUser.trim()) e.affectedUser = 'Please enter the affected user.';
    if (!shortDesc.trim()) e.shortDesc = 'Please enter a short description.';
    if (!description.trim()) e.description = 'Please enter a full description.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit({ affectedUser, shortDesc, description });
  };

  return (
    <div className="page"><TopBar goHome={goHome} />
      <main className="formMain">
        <button className="backBtn" onClick={onBack}>← Back</button>
        <div className="formLayout">
          <section className="formCard">
            <div className="formHeader">
              <div>
                <h1>Create an Incident</h1>
                <p className="formSubtitle">Logging and resolving a system incident</p>
              </div>
            </div>
            <div className="formBody">
              <p className="requiredNote"><span className="required">*</span> Indicates required field</p>

              <SectionHeading title="INCIDENT DETAILS" />

              <Field label="Affected User" required>
                <input placeholder='Name of the affected user — e.g. "Sachin"'
                  value={affectedUser} onChange={(e) => setAffectedUser(e.target.value)}
                  className={errors.affectedUser ? 'inputError' : ''} />
                {errors.affectedUser && <span className="fieldError">{errors.affectedUser}</span>}
              </Field>

              <Field label="Short Description" required>
                <input placeholder='One-line title — e.g. "EDC data sync failure"'
                  value={shortDesc} onChange={(e) => setShortDesc(e.target.value)}
                  className={errors.shortDesc ? 'inputError' : ''} />
                {errors.shortDesc && <span className="fieldError">{errors.shortDesc}</span>}
              </Field>

              <Field label="Description" required>
                <textarea rows={6}
                  placeholder="Full detail of the issue, steps to reproduce, observed behavior"
                  value={description} onChange={(e) => setDescription(e.target.value)}
                  className={errors.description ? 'inputError' : ''} />
                {errors.description && <span className="fieldError">{errors.description}</span>}
              </Field>
            </div>
          </section>

          <aside className="submitPanel">
            <button className="submitBtn" onClick={handleSubmit}>SUBMIT</button>
            <div className="requiredCard">
              <h3>Required Fields</h3>
              <div className="line" />
              {INCIDENT_REQUIRED.map((f, i) =>
                <span key={f} className={i % 2 === 1 ? 'tag dark' : 'tag'}>{f}</span>)}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

/* ─── ACCESS REQUEST TABLE ────────────────────────────── */
function AccessTable({ records, emptyText }) {
  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>
            <th>Request ID</th>
            <th>User ID</th>
            <th>Resource</th>
            <th>Requested Action</th>
            <th>Status</th>
            <th>Created On</th>
          </tr>
        </thead>
        <tbody>
          {records.length === 0
            ? <tr><td colSpan="6" className="emptyCell">{emptyText}</td></tr>
            : records.map((r) => (
              <tr key={`${r.source}-${r.requestId}`}>
                <td className="idCell">{r.requestId}</td>
                <td className="idCell">{r.userId || '—'}</td>
                <td>{r.resource || r.keyDetails || '—'}</td>
                <td style={{ textTransform: 'capitalize' }}>{r.action || '—'}</td>
                <td><span className={statusClass(r.status)}>{r.status}</span></td>
                <td><CreatedOnCell ts={r.createdAt} /></td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── INCIDENT TABLE ──────────────────────────────────── */
function IncidentTable({ records, emptyText }) {
  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>
            <th>Incident Number</th>
            <th>Affected User</th>
            <th>Short Description</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {records.length === 0
            ? <tr><td colSpan="4" className="emptyCell">{emptyText}</td></tr>
            : records.map((r) => (
              <tr key={`${r.source}-${r.requestId}`}>
                <td className="idCell">{r.incidentNumber || r.requestId}</td>
                <td>{r.affectedUser || '—'}</td>
                <td>{r.shortDesc || r.keyDetails || '—'}</td>
                <td><span className={statusClass(r.status)}>{r.status}</span></td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── DASHBOARD COMBINED TABLE ────────────────────────── */
function DashboardTable({ records, emptyText }) {
  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>
            <th>Request ID</th>
            <th>Type</th>
            <th>User ID / Incident No.</th>
            <th>Resource / Short Description</th>
            <th>Affected User</th>
            <th>Status</th>
            <th>Created On</th>
          </tr>
        </thead>
        <tbody>
          {records.length === 0
            ? <tr><td colSpan="7" className="emptyCell">{emptyText}</td></tr>
            : records.map((r) => (
              <tr key={`${r.source}-${r.requestId}`}>
                <td className="idCell">{r.requestId}</td>
                <td>
                  <span className={r.type === 'Access Request' ? 'typeBadge dark' : 'typeBadge orange'}>
                    {r.type}
                  </span>
                </td>
                <td className="idCell">
                  {r.type === 'Access Request' ? (r.userId || '—') : (r.incidentNumber || r.requestId)}
                </td>
                <td>{r.type === 'Access Request' ? (r.resource || r.keyDetails || '—') : (r.shortDesc || r.keyDetails || '—')}</td>
                <td>{r.affectedUser || '—'}</td>
                <td><span className={statusClass(r.status)}>{r.status}</span></td>
                <td><CreatedOnCell ts={r.createdAt} /></td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

function PageHeader({ title, subtitle, children }) {
  return (
    <div className="pageHeader">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="headerActions">{children}</div>
    </div>
  );
}

/* ─── DASHBOARD ───────────────────────────────────────── */
function Dashboard({ records, goHome, goAccess, goIncident }) {
  return (
    <div className="page">
      <TopBar goHome={goHome} />
      <main className="dashboardMain">
        <PageHeader title="My Requests" subtitle="Track all submitted Access Requests and Incidents.">
          <button className="primaryDark" onClick={goAccess}>User Access Requests</button>
          <button className="primaryOrange" onClick={goIncident}>Incidents</button>
          <button className="secondary" onClick={goHome}>Raise New Request</button>
        </PageHeader>
        <section className="tableCard">
          <h2>Submitted Requests</h2>
          <DashboardTable records={records} emptyText="No requests submitted yet." />
        </section>
      </main>
    </div>
  );
}

function AccessListPage({ records, goHome, goDashboard, onRefresh, statusFilter, setStatusFilter }) {
  return (
    <div className="page">
      <TopBar goHome={goHome} />
      <main className="dashboardMain">
        <PageHeader title="User Access Requests">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="headerSelect"
          >
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
          <button className="secondary" onClick={goHome}>Home</button>
          <button className="secondary" onClick={onRefresh}>Refresh</button>
          <button className="primaryOrange" onClick={goHome}>Raise New Request</button>
        </PageHeader>
        <section className="tableCard">
          <h2>User Access Requests</h2>
          <AccessTable records={records} emptyText="No user access requests found." />
        </section>
      </main>
    </div>
  );
}

function IncidentListPage({ records, goHome, goDashboard, onRefresh, statusFilter, setStatusFilter }) {
  return (
    <div className="page">
      <TopBar goHome={goHome} />
      <main className="dashboardMain">
        <PageHeader title="Incidents" >
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="headerSelect"
          >
            <option value="OPEN">Open</option>
            <option value="In progress">In Progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>
          <button className="secondary" onClick={goHome}>Home</button>
          <button className="secondary" onClick={onRefresh}>Refresh</button>
          <button className="primaryOrange" onClick={goHome}>Raise New Request</button>
        </PageHeader>
        <section className="tableCard">
          <h2>Incidents</h2>
          <IncidentTable records={records} emptyText="No incidents found." />
        </section>
      </main>
    </div>
  );
}

/* ─── TOAST NOTIFICATION ──────────────────────────────── */
function Toast({ toast }) {
  if (!toast) return null;
  const isSuccess = toast.type === 'success';
  return (
    <div className={`toastOverlay ${isSuccess ? 'toastSuccess' : 'toastError'}`}>
      <div className="toastIcon">{isSuccess ? '✅' : '❌'}</div>
      <div className="toastBody">
        <div className="toastTitle">{toast.title}</div>
        <div className="toastRows">
          {toast.rows.map((r) => (
            <div key={r.label} className="toastRow">
              <span className="toastLabel">{r.label}</span>
              <span className="toastValue">{r.value}</span>
            </div>
          ))}
        </div>
        {toast.apiStatus && (
          <div className="toastApiStatus">
            <span className={`toastApiDot ${toast.apiStatus === 'sent' ? 'dotGreen' : 'dotRed'}`} />

          </div>
        )}
        <div className="toastProgress"><div className="toastProgressBar" /></div>
      </div>
      <div className="toastClose">Auto-closing in 5s</div>
    </div>
  );
}

/* ─── APP ROOT ────────────────────────────────────────── */
export default function App() {
  // Read initial page from URL hash so refresh stays on same page
  const getInitialPage = () => {
    const hash = window.location.hash.replace('#', '');
    const valid = ['choice', 'form', 'accessList', 'incidentList', 'dashboard'];
    return valid.includes(hash) ? hash : 'choice';
  };

  const [page, setPageState] = useState(getInitialPage);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [backendAccess, setBackendAccess] = useState([]);
  const [backendIncident, setBackendIncident] = useState([]);
  const [toast, setToast] = useState(null);
  const [incidentStatusFilter, setIncidentStatusFilter] = useState('RESOLVED');
  const [accessStatusFilter, setAccessStatusFilter] = useState('PENDING');

  // Sync page state to URL hash
  const setPage = (p) => {
    setPageState(p);
    window.location.hash = p;
  };

  // Listen for browser back/forward
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      const valid = ['choice', 'form', 'accessList', 'incidentList', 'dashboard'];
      if (valid.includes(hash)) setPageState(hash);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = (data) => {
    setToast(data);
    setTimeout(() => setToast(null), 5000);
  };

  /* Send ticket payload to backend API */
  const dispatchTicket = async (endpoint, payload) => {
    const endpointMap = {
      access: '/user-access/create-request',
      incident: '/incident-triage/create-incident',
    };

    const canonicalEndpoint = endpoint.includes('user-access')
      ? endpointMap.access
      : endpoint.includes('incident-triage')
        ? endpointMap.incident
        : endpoint;

    try {
      const res = await fetch(`${API_BASE}${canonicalEndpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const text = await res.text();
        return { status: 'failed', error: `HTTP ${res.status} — ${text || res.statusText}` };
      }
      await res.json();
      return { status: 'sent' };
    } catch (err) {
      // "Failed to fetch" = backend not reachable
      const msg = err.message.toLowerCase().includes('fetch')
        ? 'Backend not reachable — is the FastAPI server running on port 8001?'
        : err.message;
      return { status: 'failed', error: msg };
    }
  };

  const normalizeAccess = (item) => ({
    source: 'backend', requestId: item.request_id, type: 'Access Request',
    userId: item.user_name || '—', resource: item.resource_name, action: item.requested_action,
    studyId: '—', keyDetails: `${item.resource_name} — ${item.requested_action}`,
    status: item.status, affectedUser: null, incidentNumber: null, shortDesc: null,
    createdAt: item.created_at ? new Date(item.created_at) : null,
    comments: `${item.user_name} requested ${item.requested_action} access for ${item.resource_name}.`,
  });

  const normalizeIncident = (item) => ({
    source: 'backend', requestId: item.number, type: 'Incident',
    userId: null, resource: null, action: null, studyId: null,
    keyDetails: item.short_description || '-', shortDesc: item.short_description,
    affectedUser: item.assigned_to || 'Unassigned', incidentNumber: item.number,
    status: item.state, createdAt: item.created_at ? new Date(item.created_at) : null,
    comments: `${item.short_description} | Assigned to: ${item.assigned_to || 'Unassigned'}`,
  });

  const loadBackendRecords = async (incStatus = incidentStatusFilter, accStatus = accessStatusFilter) => {
    const [a, i] = await Promise.allSettled([
      apiFetch(`/user-access/get-access-requests?status=${accStatus}`),
      apiFetch(`/incident-triage/get-incidents?status=${incStatus}`),
    ]);
    if (a.status === 'fulfilled') setBackendAccess((a.value.data || []).map(normalizeAccess));
    if (i.status === 'fulfilled') setBackendIncident((i.value.incidents || []).map(normalizeIncident));
  };

  useEffect(() => { loadBackendRecords(incidentStatusFilter, accessStatusFilter); }, [incidentStatusFilter, accessStatusFilter]);

  const allRecords = useMemo(() => [...backendAccess, ...backendIncident], [backendAccess, backendIncident]);
  const accessRecords = useMemo(() => [...backendAccess], [backendAccess]);
  const incidentRecords = useMemo(() => [...backendIncident].sort((a, b) => (b.incidentNumber || '').localeCompare(a.incidentNumber || '')), [backendIncident]);

  const handleAccessSubmit = async (form) => {
    const now = new Date();
    const userId = genUserId();
    const reqId = genAccessId();

    /* Fire API — no local record created */
    const apiResult = await dispatchTicket('/user-access/create-request', {
      user_id: "",
      resource_name: form.resource,
      requested_action: form.action,
      justification: form.justification
    });

    /* Refresh backend records so the new entry appears without duplication */
    await loadBackendRecords();

    showToast({
      type: 'success',
      title: '🎫 Access Request Submitted',
      rows: [
        { label: 'Request ID', value: reqId },
        { label: 'User ID', value: userId },
        { label: 'Resource', value: form.resource },
        { label: 'Action', value: form.action },
        { label: 'Status', value: 'Pending' },
        { label: 'Submitted', value: now.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) },
      ],
      apiStatus: apiResult.status,
      apiError: apiResult.error,
    });

    setPage('accessList');
  };

  const handleIncidentSubmit = async (form) => {
    const now = new Date();
    const incNum = genIncidentNum();

    /* Fire API — no local record created */
    const apiResult = await dispatchTicket('/incident-triage/create-incident', {
      number: incNum,
      affected_user: form.affectedUser,
      short_description: form.shortDesc,
      description: form.description,
      assigned_to: form.affectedUser,
      state: 'Open',
    });

    /* Refresh backend records so the new entry appears without duplication */
    await loadBackendRecords();

    showToast({
      type: 'success',
      title: '🚨 Incident Ticket Created',
      rows: [
        { label: 'Incident No.', value: incNum },
        { label: 'Affected User', value: form.affectedUser },
        { label: 'Short Description', value: form.shortDesc },
        { label: 'Status', value: 'Open' },
        { label: 'Created', value: now.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }) },
      ],
    });

    setPage('incidentList');
  };

  const goHome = () => setPage('choice');

  return (
    <>
      <Toast toast={toast} />
      {page === 'choice' && <ChoicePage goHome={goHome} onSelect={(type) => { setSelectedRequest(type); setPage('form'); }} goAccess={() => setPage('accessList')} goIncident={() => setPage('incidentList')} goDashboard={() => setPage('dashboard')} />}
      {page === 'form' && selectedRequest === 'access' && <AccessRequestForm goHome={goHome} onBack={goHome} onSubmit={handleAccessSubmit} />}
      {page === 'form' && selectedRequest === 'incident' && <IncidentForm goHome={goHome} onBack={goHome} onSubmit={handleIncidentSubmit} />}
      {page === 'accessList' && (
        <AccessListPage
          records={accessRecords}
          goHome={() => setPage('choice')}
          goDashboard={() => setPage('dashboard')}
          onRefresh={() => loadBackendRecords(incidentStatusFilter, accessStatusFilter)}
          statusFilter={accessStatusFilter}
          setStatusFilter={setAccessStatusFilter}
        />
      )}
      {page === 'incidentList' && <IncidentListPage records={incidentRecords} goHome={goHome} goDashboard={() => setPage('dashboard')} onRefresh={() => loadBackendRecords(incidentStatusFilter)} statusFilter={incidentStatusFilter} setStatusFilter={setIncidentStatusFilter} />}
      {page === 'dashboard' && <Dashboard records={allRecords} goHome={goHome} goAccess={() => setPage('accessList')} goIncident={() => setPage('incidentList')} />}
    </>
  );
}
