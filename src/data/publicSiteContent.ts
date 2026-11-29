import { GITHUB_REPOSITORY_URL } from '../config/openSourceConfig';

export type ModuleDomainId =
  | 'itsm'
  | 'cmdb'
  | 'iam'
  | 'governance'
  | 'automation_ai'
  | 'integrations';

export type FeatureStatus = 'Available' | 'Advisory Only' | 'Planned';

export interface ModuleDeepDive {
  id: string;
  domain: ModuleDomainId;
  domainLabel: string;
  name: string;
  summary: string;
  status: FeatureStatus;
  portalAccess: string;
  permissions: string[];
  workflowSteps: string[];
  endpoints: string[];
  sandboxPortal: 'super_admin' | 'employee' | 'iam' | 'end_user';
  sandboxRoute: string;
  docsTopicId: string;
}

export const MODULE_DEEP_DIVES: ModuleDeepDive[] = [
  {
    id: 'incidents',
    domain: 'itsm',
    domainLabel: 'ITSM & Delivery',
    name: 'Incident Management',
    summary:
      'ITIL-aligned incident lifecycle spanning portal/telephony/monitor intake, P1–P4 prioritization, live SLA timers, assignment queues, work notes, native attachments, and problem linking.',
    status: 'Available',
    portalAccess: 'Employee Operations, Super Admin & End-User Reporting',
    permissions: ['incidents:read', 'incidents:write'],
    workflowSteps: [
      'Intake ticket created via Web, Desktop, Android, or Telephony screen-pop',
      'SLA target calculated server-side based on active tenant P1–P4 policy',
      'Operator triages (optional advisory Gemini triage), logs work notes, and attaches files',
      'Operator resolves with mandatory resolution notes and customer closure confirmation',
    ],
    endpoints: [
      'GET /api/v1/incidents',
      'POST /api/v1/incidents',
      'POST /api/v1/incidents/{id}/assign',
      'POST /api/v1/incidents/{id}/resolve',
      'POST /api/v1/incidents/{id}/close',
    ],
    sandboxPortal: 'employee',
    sandboxRoute: '/incidents',
    docsTopicId: 'itsm-modules',
  },
  {
    id: 'requests',
    domain: 'itsm',
    domainLabel: 'ITSM & Delivery',
    name: 'Service Request Management',
    summary:
      'Self-service catalog offerings with structured intake forms, multi-stage designated human approvers, maker-checker enforcement, and fulfillment tracking.',
    status: 'Available',
    portalAccess: 'End-User Catalog, Employee Fulfillment, Approvers & Super Admin',
    permissions: ['incidents:read', 'incidents:write', 'requests:approve'],
    workflowSteps: [
      'End-user or staff selects a catalog item or custom service form',
      'Sequential approval stages notify backend-designated human approvers',
      'Authorized approvers approve or reject stage decisions with audit notes',
      'Operations fulfills and completes delivery tracking',
    ],
    endpoints: [
      'GET /api/v1/requests/catalog',
      'GET /api/v1/requests',
      'POST /api/v1/requests',
      'POST /api/v1/requests/{id}/approvals/{approval_id}/decision',
      'POST /api/v1/requests/{id}/fulfill',
    ],
    sandboxPortal: 'employee',
    sandboxRoute: '/requests',
    docsTopicId: 'itsm-modules',
  },
  {
    id: 'problems',
    domain: 'itsm',
    domainLabel: 'ITSM & Delivery',
    name: 'Problem Management',
    summary:
      'Root cause analysis (RCA), Known Error Database (KEDB) classification, documented workarounds, and bidirectional linking to recurring incidents and remedial changes.',
    status: 'Available',
    portalAccess: 'Employee Operations & Super Admin',
    permissions: ['incidents:read', 'incidents:write'],
    workflowSteps: [
      'Create problem investigation linked to one or more underlying incidents',
      'Capture Root Cause Analysis (RCA) and operational workaround notes',
      'Flag recurring signature as a Known Error and optionally initiate a Change Request',
      'Publish verified permanent solution and close linked operational trail',
    ],
    endpoints: [
      'GET /api/v1/problems',
      'POST /api/v1/problems',
      'PATCH /api/v1/problems/{id}',
      'POST /api/v1/problems/{id}/incidents/{incident_id}',
    ],
    sandboxPortal: 'employee',
    sandboxRoute: '/problems',
    docsTopicId: 'itsm-modules',
  },
  {
    id: 'changes',
    domain: 'itsm',
    domainLabel: 'ITSM & Delivery',
    name: 'Change Management & CAB',
    summary:
      'Standard, Normal, and Emergency change governance with risk scores, implementation/rollback/test plans, scheduling windows, and strictly human Change Advisory Board voting.',
    status: 'Available',
    portalAccess: 'Change Owners, CAB Members & Super Admin',
    permissions: ['incidents:read', 'incidents:write', 'changes:cab_vote'],
    workflowSteps: [
      'Draft change with documented implementation, test, and rollback plans',
      'Run optional Gemini advisory risk check (returns requiresHumanApproval: true)',
      'Submit to CAB where human CAB seats cast recorded approve/reject/abstain votes',
      'Schedule window, implement, verify, and record final outcome',
    ],
    endpoints: [
      'GET /api/v1/changes',
      'POST /api/v1/changes',
      'POST /api/v1/changes/{id}/status',
      'POST /api/v1/changes/{id}/cab-seats/{seat_id}/vote',
    ],
    sandboxPortal: 'employee',
    sandboxRoute: '/changes',
    docsTopicId: 'itsm-modules',
  },
  {
    id: 'cmdb',
    domain: 'cmdb',
    domainLabel: 'CMDB & Asset Inventory',
    name: 'CMDB & IT Asset Lifecycle',
    summary:
      'Unified registry for hardware assets, configuration item (CI) dependency relationships, consumable inventory thresholds, software license seats, vendor contracts, and domain/SSL tracking.',
    status: 'Available',
    portalAccess: 'Asset Managers, Operations & FinOps',
    permissions: ['assets:read', 'assets:write'],
    workflowSteps: [
      'Register laptops, servers, networking gear, or software entitlements by tenant',
      'Map upstream/downstream CMDB dependency edges (depends_on, hosts, connects_to)',
      'Link impacted CIs directly onto Incidents and Change Requests',
      'Monitor low-stock inventory alerts and over-allocated license compliance',
    ],
    endpoints: [
      'GET /api/v1/assets',
      'POST /api/v1/assets',
      'GET /api/v1/cmdb/relations',
      'GET /api/v1/inventory',
      'GET /api/v1/software-licenses',
    ],
    sandboxPortal: 'employee',
    sandboxRoute: '/assets',
    docsTopicId: 'itsm-modules',
  },
  {
    id: 'iam',
    domain: 'iam',
    domainLabel: 'Identity & Access',
    name: 'Centralized IAM & Device Trust',
    summary:
      'Backend-verified identity management with Argon2id hashing, 4 separated portals, granular policy scopes, active session inventory, MFA foundations, and managed device enrollment.',
    status: 'Available',
    portalAccess: 'IAM Officers & Super Admin',
    permissions: ['iam:manage', 'devices:enroll_code'],
    workflowSteps: [
      'Issue scoped role policies and company access identifiers inside IAM Portal',
      'Generate single-use device enrollment codes bound to target staff accounts',
      'Native desktop and enterprise clients authenticate via JWT + rotating refresh tokens',
      'Inspect active sessions or revoke compromised devices immediately',
    ],
    endpoints: [
      'POST /api/v1/auth/login',
      'POST /api/v1/auth/refresh',
      'GET /api/v1/auth/me',
      'GET /api/v1/auth/sessions',
      'POST /api/v1/auth/device/enroll',
    ],
    sandboxPortal: 'iam',
    sandboxRoute: '/iam',
    docsTopicId: 'authentication',
  },
  {
    id: 'governance',
    domain: 'governance',
    domainLabel: 'Enterprise Governance',
    name: 'Governance & Multi-Tenant Controls',
    summary:
      'Database-enforced PostgreSQL Row-Level Security (RLS) separating organizations cleanly, paired with Super Admin portal branding, SLA target definitions, and module availability gates.',
    status: 'Available',
    portalAccess: 'Super Admin Exclusive',
    permissions: ['tenants:admin'],
    workflowSteps: [
      'Derive active organization from verified JWT claim and transaction-local RLS GUC',
      'Toggle per-organization ITSM modules cleanly (propagates across Web & Mobile RBAC)',
      'Customize company portal branding and SLA hour policies per severity',
      'Prevent cross-tenant ID guessing (IDOR) at database session boundary',
    ],
    endpoints: [
      'GET /api/v1/organizations',
      'POST /api/v1/organizations/switch',
      'PATCH /api/v1/governance/organizations/{id}/modules',
      'PATCH /api/v1/governance/organizations/{id}/sla',
    ],
    sandboxPortal: 'super_admin',
    sandboxRoute: '/tenants',
    docsTopicId: 'administration',
  },
  {
    id: 'workflows',
    domain: 'automation_ai',
    domainLabel: 'Automation & Advisory AI',
    name: 'Approvals & Process Workflows',
    summary:
      'Visual pre-close process mapper, configurable ticket routing rules, custom intake form builder, and centralized approval queues across service delivery.',
    status: 'Available',
    portalAccess: 'Operations Leads, Workflow Architects & Super Admin',
    permissions: ['workflows:manage', 'requests:approve'],
    workflowSteps: [
      'Design visual process graphs and multi-step execution traces per ITSM module',
      'Configure source-channel and priority ticket auto-routing policies',
      'Enforce designated human approval stages without client-side spoofing',
      'Track execution counts and run step traces',
    ],
    endpoints: [
      'GET /api/v1/workflows',
      'POST /api/v1/workflows/{id}/execute',
      'GET /api/v1/ticket-workflows',
      'POST /api/v1/approvals/{id}/decide',
    ],
    sandboxPortal: 'super_admin',
    sandboxRoute: '/workflows',
    docsTopicId: 'administration',
  },
  {
    id: 'audit',
    domain: 'governance',
    domainLabel: 'Enterprise Governance',
    name: 'Audit & Compliance Ledger',
    summary:
      'Append-only PostgreSQL audit logs capturing actor, organization, module, target record, outcome, request ID, and AI interaction history with UPDATE/DELETE privileges revoked.',
    status: 'Available',
    portalAccess: 'IAM Officers, Auditors & Super Admin',
    permissions: ['audit:read', 'iam:manage'],
    workflowSteps: [
      'Emit structured audit rows inside FastAPI service handlers and auth middleware',
      'Persist records in append-only tables blocking historical tampering',
      'Filter compliance streams by actor, module, action, or outcome',
      'Export operational SLA, aging, and asset summaries for governance reviews',
    ],
    endpoints: [
      'GET /api/v1/audit-logs',
      'GET /api/v1/reports/summary',
      'GET /api/v1/ai/usage',
    ],
    sandboxPortal: 'super_admin',
    sandboxRoute: '/reports',
    docsTopicId: 'security',
  },
  {
    id: 'integrations',
    domain: 'integrations',
    domainLabel: 'Integrations & Comms',
    name: 'Integrations, Webhooks & Telephony',
    summary:
      'Encrypted backend adapters for Google Workspace (Drive, Sheets, Forms, Chat), Twilio voice/CTI screen-pop, and HMAC-SHA256 webhooks with SSRF egress validation.',
    status: 'Available',
    portalAccess: 'IT Operations & Super Admin',
    permissions: ['incidents:write', 'tenants:admin'],
    workflowSteps: [
      'Encrypt integration secrets and OAuth tokens at rest via Fernet (INTEGRATION_ENCRYPTION_KEY)',
      'Validate outbound webhook URLs against SSRF private-IP/metadata blocklists',
      'Verify inbound webhooks with HMAC signatures and replay timestamp windows',
      'Process retries reliably via Redis-backed background worker queue',
    ],
    endpoints: [
      'GET /api/v1/integrations/connections',
      'POST /api/v1/integrations/google/execute',
      'GET /api/v1/integrations/webhooks',
      'GET /api/v1/integrations/telephony/calls',
    ],
    sandboxPortal: 'employee',
    sandboxRoute: '/telephony',
    docsTopicId: 'api-integration',
  },
  {
    id: 'ai-advisory',
    domain: 'automation_ai',
    domainLabel: 'Automation & Advisory AI',
    name: 'Advisory-Only AI Assistance',
    summary:
      'Backend-proxied Gemini recommendations for incident triage, CAB change risk checklists, KB article drafting, and ITSM Copilot. Strictly advisory—never takes autonomous restricted actions.',
    status: 'Advisory Only',
    portalAccess: 'Authenticated Operations Staff (with Org Quota Controls)',
    permissions: ['incidents:read', 'incidents:write'],
    workflowSteps: [
      'Backend enforces per-organization daily token quotas and per-user sliding-window limits',
      'Prompt and output run through backend GEMINI_API_KEY (zero browser-exposed keys)',
      'Responses explicitly include requiresHumanApproval: true and log to ai_interaction_logs',
      'AI can never cast CAB votes, approve requests, change IAM policies, or mutate Super Admin settings',
    ],
    endpoints: [
      'POST /api/v1/ai/triage-incident',
      'POST /api/v1/ai/triage-assistant',
      'POST /api/v1/ai/assess-change',
      'POST /api/v1/ai/draft-kb',
      'POST /api/v1/ai/copilot',
    ],
    sandboxPortal: 'employee',
    sandboxRoute: '/incidents',
    docsTopicId: 'security',
  },
  {
    id: 'global-search',
    domain: 'itsm',
    domainLabel: 'ITSM & Delivery',
    name: 'RBAC-Scoped Global Search',
    summary:
      'Cross-module search index querying Incidents, Service Requests, Problems, Changes, CMDB Assets, and Knowledge Articles strictly filtered by server-side tenant & permission scopes.',
    status: 'Available',
    portalAccess: 'All Authenticated Staff & Scoped End-Users',
    permissions: ['incidents:read', 'assets:read'],
    workflowSteps: [
      'Accept search query across Web header bar, Desktop palette, or Android Search tab',
      'Backend evaluates effective RBAC scopes and tenant RLS before executing queries',
      'End-user portal sessions remain constrained to own records & public KB',
      'Return categorized hits with direct workspace deep-links',
    ],
    endpoints: ['GET /api/v1/search?q=...&limit=20'],
    sandboxPortal: 'employee',
    sandboxRoute: '/watchtower',
    docsTopicId: 'api-integration',
  },
  {
    id: 'self-service',
    domain: 'itsm',
    domainLabel: 'ITSM & Delivery',
    name: 'End-User Self-Service Portal',
    summary:
      'Clean employee-facing portal for reporting IT issues, browsing service catalog offerings, reading public Knowledge Base guides, and monitoring Service Status.',
    status: 'Available',
    portalAccess: 'End-User Self-Service Portal & Mobile App',
    permissions: ['end_user:self_service'],
    workflowSteps: [
      'Employees sign in through dedicated /login/portal or mobile End-User portal mode',
      'Browse approved Knowledge Base articles and live service availability',
      'Submit new IT incidents or structured hardware/access requests',
      'Track personal ticket progress without exposure to internal operator queues',
    ],
    endpoints: [
      'GET /api/v1/incidents',
      'GET /api/v1/requests/catalog',
      'POST /api/v1/requests',
      'GET /api/v1/knowledge',
    ],
    sandboxPortal: 'end_user',
    sandboxRoute: '/portal',
    docsTopicId: 'getting-started',
  },
];

export interface OriginPillar {
  number: string;
  title: string;
  problem: string;
  resolution: string;
}

export const ORIGIN_WHY_PILLARS: OriginPillar[] = [
  {
    number: '01',
    title: 'End Per-Seat ITSM Gatekeeping',
    problem:
      'Small IT teams, schools, and growing engineering orgs are priced out of structured incident, change, and CMDB workflows by enterprise per-agent licensing.',
    resolution:
      'SCRIBBLE-IT delivers complete ITIL delivery, Change Advisory Boards, CMDB dependency mapping, and SLA automation 100% free under AGPL-3.0-only.',
  },
  {
    number: '02',
    title: 'Database-Layer Tenant & Role Isolation',
    problem:
      'Many open-source helpdesks treat multi-tenancy and RBAC as thin frontend filters, leaving organizations exposed to IDOR and blurred admin boundaries.',
    resolution:
      'Every workspace runs inside separated portals (Super Admin, IAM, Operations, End-User) backed by PostgreSQL 16 Row-Level Security and Argon2id auth.',
  },
  {
    number: '03',
    title: 'Human Accountability Over Autonomous AI',
    problem:
      'Modern tools increasingly hand ticket approvals, security roles, or production change votes to opaque autonomous AI bots.',
    resolution:
      'SCRIBBLE-IT enforces an immutable advisory-only AI boundary: Gemini assists triage and checklists via backend quotas, while humans make every restricted decision.',
  },
  {
    number: '04',
    title: 'Real Native Clients From One Shared Core',
    problem:
      'Wrapped Electron browsers or mobile WebViews waste memory, bypass hardware keystores, and break field usability when network drops.',
    resolution:
      'Shared @scribble-it/* TypeScript contracts power native Tauri 2 desktop installers (Windows, macOS, Linux), React 19 Web, and Expo native Android.',
  },
];

export interface OriginMilestone {
  chapter: string;
  phase: string;
  title: string;
  summary: string;
  artifact: string;
}

export const ORIGIN_HOW_TIMELINE: OriginMilestone[] = [
  {
    chapter: 'Chapter 01',
    phase: 'Origin',
    title: 'Conceived Inside Njure Group by NEEREJ S SURESAN',
    summary:
      'Started as an internal operations blueprint to replace fragmented spreadsheets, shared inbox threads, and undocumented hardware trackers with one structured IT workbench.',
    artifact: 'Problem Discovery & Core ITIL Spec',
  },
  {
    chapter: 'Chapter 02',
    phase: 'Unified Domain',
    title: 'Designing 31 Interconnected ITSM & CMDB Modules',
    summary:
      'Modeled Incidents, Service Requests, Problems, Known Errors, Changes/CAB, Watchtower, Morning Checks, Assets, Inventory, Licenses, and Contracts cleanly together.',
    artifact: 'packages/types · packages/rbac',
  },
  {
    chapter: 'Chapter 03',
    phase: 'Security Core',
    title: 'FastAPI Control Plane & PostgreSQL 16 Row-Level Security',
    summary:
      'Built 50 SQLAlchemy 2.x async models, Alembic migrations, append-only audit logs with UPDATE/DELETE revoked, Argon2id credentials, and rotating JWT refresh tokens.',
    artifact: 'backend/app · security_spec.md',
  },
  {
    chapter: 'Chapter 04',
    phase: 'Native Desktop',
    title: 'Expanding to Windows, macOS & Linux via Tauri 2',
    summary:
      'Paired our React core with native Rust bindings integrating Windows Credential Manager, Apple Keychain, Freedesktop Secret Service, and scribbleit:// deep links.',
    artifact: 'src-tauri · GitHub Releases CI',
  },
  {
    chapter: 'Chapter 05',
    phase: 'Native Mobile',
    title: 'Shipping Genuine Native Android via Expo & SecureStore',
    summary:
      'Built mobile/android (in.njuretech.scribbleit) using native components, offline queueing, biometric locks, and hardware-encrypted token storage—zero WebViews.',
    artifact: 'mobile/android · APK & AAB Pipeline',
  },
  {
    chapter: 'Chapter 06',
    phase: 'Njure Tech Evolution',
    title: 'Released Openly Under Njure Tech (formally Njure Group)',
    summary:
      'Published openly under AGPL-3.0-only with Section 7 App Store Distribution Exception so organizations worldwide can audit, self-host, and contribute freely.',
    artifact: 'scribbleit.njuregroup.in · AGPL-3.0',
  },
];

export interface PortalPageRoute {
  name: string;
  path: string;
  audience: string;
  summary: string;
}

export const PORTAL_PAGE_DIRECTORY: PortalPageRoute[] = [
  {
    name: 'Platform Overview',
    path: '/',
    audience: 'Executives & Evaluators',
    summary: 'Complete system proposition, live module sandbox, release status matrix, and quickstarts.',
  },
  {
    name: 'Why & How We Started',
    path: '/story',
    audience: 'Community & Adopters',
    summary: 'Origin thesis, 6-chapter engineering timeline, Njure Tech identity, and brand architecture.',
  },
  {
    name: 'Capabilities & RBAC Matrix',
    path: '/features',
    audience: 'ITSM Architects',
    summary: 'Deep-dive specifications across 13 core modules, RBAC scopes, and FastAPI endpoints.',
  },
  {
    name: 'Download Center',
    path: '/downloads',
    audience: 'IT Operators & Sysadmins',
    summary: 'SHA-256 verified Windows, macOS, Linux, and Android installers plus Docker deployment.',
  },
  {
    name: 'Documentation Portal',
    path: '/docs',
    audience: 'DevOps & Engineers',
    summary: 'Searchable multi-chapter reference covering setup, security specs, APIs, and mobile CI.',
  },
  {
    name: 'Open Source & Governance',
    path: '/open-source',
    audience: 'Contributors & Auditors',
    summary: 'AGPL-3.0-only + Section 7 Exception legal terms, contribution paths, and voluntary support.',
  },
];

export interface DocTopic {
  id: string;
  category: string;
  title: string;
  summary: string;
  bullets: string[];
  codeSnippet?: string;
  repoDocPath?: string;
}

export const DOCUMENTATION_TOPICS: DocTopic[] = [
  {
    id: 'why-scribble-it',
    category: 'Foundations & Origin',
    title: 'Why SCRIBBLE-IT Was Created',
    summary:
      'Learn why NEEREJ S SURESAN and Njure Tech (formally Njure Group) founded SCRIBBLE-IT to replace overpriced per-seat ITSM suites with transparent, multi-tenant open-source engineering.',
    bullets: [
      'Most enterprise service desks withhold RBAC, CAB governance, CMDB topology, and audit immutability behind high per-seat paywalls.',
      'SCRIBBLE-IT provides every organization—startups, schools, MSPs, and enterprises—the complete 31-module suite completely free under AGPL-3.0-only.',
      'Security boundaries are never cosmetic: non-superuser PostgreSQL Row-Level Security isolates tenants directly inside SQL transactions.',
      'Gemini AI capabilities stay strictly advisory via backend quotas and append-only AI logs, keeping humans accountable for every approval and change vote.',
    ],
    repoDocPath: 'README.md',
  },
  {
    id: 'how-it-started',
    category: 'Foundations & Origin',
    title: 'How SCRIBBLE-IT Started & Evolved',
    summary:
      'Trace the technical progression from internal Njure Group operations tooling to a unified five-platform open-source ecosystem.',
    bullets: [
      'Stage 1 (Domain Blueprint): Modeled full ITIL workflows—Incidents, Requests, Problems, Changes, SLAs, and Assets—without brittle third-party plugin dependencies.',
      'Stage 2 (Shared TypeScript Core): Extracted canonical domain types, RBAC evaluation rules, and single-flight API transport into packages/*.',
      'Stage 3 (Zero-Trust Backend): Built FastAPI /api/v1, 50 async SQLAlchemy models, Argon2id hashing, and Fernet secret encryption.',
      'Stage 4 (Native Clients): Added Rust + Tauri 2 desktop installers for Windows, macOS, and Linux, plus an Expo native Android app backed by SecureStore.',
    ],
    repoDocPath: 'docs/architecture/repository-audit.md',
  },
  {
    id: 'getting-started',
    category: 'Foundations & Origin',
    title: 'Getting Started',
    summary:
      'Understand the SCRIBBLE-IT monorepo layout spanning the React 19 SPA, shared @scribble-it/* packages, FastAPI + PostgreSQL backend, Tauri 2 desktop clients, and Expo Android app.',
    bullets: [
      'Frontend workspace runs on Vite 8 + React 19 + TypeScript + Tailwind CSS v4.',
      'Shared packages under packages/* (types, rbac, api-client, design-tokens) contain zero browser DOM dependencies.',
      'Backend services under backend/ run FastAPI (/api/v1), SQLAlchemy 2.x Async, Alembic, PostgreSQL 16 (RLS), and Redis 7.',
      'Dedicated clients cover Windows/macOS/Linux (Tauri 2) and native Android (Expo / React Native).',
    ],
    codeSnippet: `git clone ${GITHUB_REPOSITORY_URL}.git\ncd Scribble-IT-Test\nnpm install\nnpm run typecheck:packages\nnpm run test:frontend\nnpm run build`,
    repoDocPath: 'README.md',
  },
  {
    id: 'installation',
    category: 'Foundations & Origin',
    title: 'Platform Installation Overview',
    summary:
      'Choose between cloud-hosted containers, self-hosted Docker Compose, native Desktop packages (Windows, macOS, Linux), or the Android APK.',
    bullets: [
      'Every prebuilt binary is published strictly through GitHub Releases alongside SHA-256 checksum manifests.',
      'Web frontend builds cleanly as a static Vite SPA or behind Nginx reverse proxy.',
      'Self-hosted backend deployments require Python 3.11+, PostgreSQL 16 (non-superuser runtime role), and Redis 7.',
    ],
    codeSnippet: `docker compose up -d --build\n# Health check:\ncurl -fsS http://127.0.0.1:8000/api/v1/health/ready`,
    repoDocPath: 'docs/deployment/self-hosted-guide.md',
  },
  {
    id: 'windows',
    category: 'Desktop & Mobile Clients',
    title: 'Windows Desktop App',
    summary:
      'Tauri 2 Windows 10/11 (x64) native desktop application with NSIS (.exe) and WiX (.msi) installers and Windows Credential Manager secret persistence.',
    bullets: [
      'Minimum OS: Windows 10 (Version 1809+) or Windows 11 64-bit with WebView2 Runtime.',
      'Tokens (JWT access, refresh, organization ID) persist natively in Windows Credential Manager via Rust keyring.',
      'Verified unsigned build: always validate the published SHA-256 checksum before launching past SmartScreen.',
    ],
    codeSnippet: `Get-FileHash .\\SCRIBBLE-IT_1.0.0_x64-setup.exe -Algorithm SHA256\n# Local build on Windows:\npowershell -ExecutionPolicy Bypass -File scripts/build-windows-release.ps1 -VerifyInstall`,
    repoDocPath: 'docs/desktop/windows-installation-guide.md',
  },
  {
    id: 'macos',
    category: 'Desktop & Mobile Clients',
    title: 'macOS Desktop App',
    summary:
      'Native Tauri 2 Apple Silicon (arm64) and Intel (x86_64) .dmg installers backed by Apple Keychain and WKWebView.',
    bullets: [
      'Minimum OS: macOS 12 Monterey or newer (separate Apple Silicon and Intel .dmg installers).',
      'Stores tokens in Apple Keychain (Security.framework) with Hardened Runtime entitlements.',
      'Unsigned / non-notarized builds require Control-click -> Open after SHA-256 verification.',
    ],
    codeSnippet: `shasum -a 256 ~/Downloads/SCRIBBLE-IT_*.dmg\n# Native macOS build & DMG mount verification:\nbash scripts/build-macos-release.sh --verify-install`,
    repoDocPath: 'docs/desktop/macos-installation-guide.md',
  },
  {
    id: 'linux',
    category: 'Desktop & Mobile Clients',
    title: 'Linux Desktop App',
    summary:
      'Native Tauri 2 x86_64 packages (.deb, .rpm, .AppImage) integrating WebKitGTK 4.1, Freedesktop Secret Service keyring storage, and XDG deep links.',
    bullets: [
      'Distributions tested on Ubuntu 22.04+ / Debian 12+ (.deb), Fedora / RHEL 9+ (.rpm), and portable AppImage.',
      'Requires Freedesktop Secret Service provider (gnome-keyring or KWallet) for credential storage.',
    ],
    codeSnippet: `sha256sum ~/Downloads/SCRIBBLE-IT*\nsudo apt install ./SCRIBBLE-IT_1.0.0_amd64.deb\n# Or Fedora/RHEL:\nsudo dnf install ./SCRIBBLE-IT-1.0.0-1.x86_64.rpm`,
    repoDocPath: 'docs/desktop/linux-installation-guide.md',
  },
  {
    id: 'android',
    category: 'Desktop & Mobile Clients',
    title: 'Android Mobile Application',
    summary:
      'Official native SCRIBBLE-IT Android application (in.njuretech.scribbleit) built with React Native, Expo Router, expo-secure-store, and shared @scribble-it/* packages.',
    bullets: [
      'True native UI components (not a wrapped webview): bottom tab navigation, pull-to-refresh, keyboard-safe forms, Android back-button handling, and offline detection.',
      'JWT access/refresh tokens persist encrypted in Android Keystore via expo-secure-store.',
      'Configurable API server endpoint supporting HTTPS production servers or local emulator development (http://10.0.2.2:8000).',
      'iOS client remains Coming Soon and is intentionally excluded from current mobile builds.',
    ],
    codeSnippet: `cd mobile/android\nnpm ci\nnpx expo prebuild --platform android\nbash ../../scripts/build-android-release.sh`,
    repoDocPath: 'docs/mobile/android-installation-guide.md',
  },
  {
    id: 'configuration',
    category: 'Operations & Setup',
    title: 'Environment & Runtime Configuration',
    summary:
      'Configure frontend SPA build variables, FastAPI backend secrets, database RLS URLs, and mobile/desktop server endpoint targets safely.',
    bullets: [
      'Never embed private secrets (GEMINI_API_KEY, JWT signing keys, INTEGRATION_ENCRYPTION_KEY, DB passwords) in Vite VITE_* or Expo EXPO_PUBLIC_* variables.',
      'Configure VITE_API_BASE_URL (Web/Desktop) or EXPO_PUBLIC_API_BASE_URL (Android) to point to your HTTPS FastAPI instance.',
      'Backend validates CORS allowlists strictly (never wildcard credentials) and exposes /api/v1/client/config for client bootstrap discovery.',
    ],
    codeSnippet: `# Backend .env excerpt (server-only)\nDATABASE_URL=postgresql+asyncpg://scribble_app:***@db:5432/scribble_it\nREDIS_URL=redis://redis:6379/0\nJWT_SECRET_KEY=<32+byte-random-secret>\nINTEGRATION_ENCRYPTION_KEY=<fernet-key>\nGEMINI_API_KEY=<server-only-key>`,
    repoDocPath: 'docs/deployment/backend-foundation.md',
  },
  {
    id: 'authentication',
    category: 'Security & Identity',
    title: 'Authentication & Sessions',
    summary:
      'Four-portal authentication architecture powered by Argon2id password verification, short-lived JWT access tokens, and rotating refresh tokens with reuse detection.',
    bullets: [
      'Dedicated portals: Super Admin (/login/admin), Employee Ops (/login/employee), IAM Officer (/login/iam), and End-User (/login/portal).',
      'Access tokens live 15 minutes; single-flight automatic rotation exchanges refresh tokens via POST /api/v1/auth/refresh.',
      'Refresh token reuse invalidates the session family and notifies active clients to clear native vaults.',
      'Desktop and Android clients send X-Scribble-Client-* headers for accurate per-device session inventory & remote revocation.',
    ],
    repoDocPath: 'security_spec.md',
  },
  {
    id: 'user-management',
    category: 'Security & Identity',
    title: 'User, Role & RBAC Management',
    summary:
      'Server-computed effective permissions shared between backend endpoints and frontend navigation rules via @scribble-it/rbac.',
    bullets: [
      'Canonical scopes include incidents:read, incidents:write, assets:read, assets:write, requests:approve, changes:cab_vote, workflows:manage, iam:manage, devices:enroll_code, tenants:admin, billing:read, audit:read.',
      'Unauthorized navigation items and routes are hidden or denied consistently across Web, Desktop, and Android.',
      'Organization switching re-issues a tenant-scoped JWT token verified against user memberships.',
    ],
    repoDocPath: 'docs/architecture/shared-packages.md',
  },
  {
    id: 'itsm-modules',
    category: 'Operations & Setup',
    title: 'ITSM Modules & Workflows',
    summary:
      'Operate unified Incident, Service Request, Problem, Change/CAB, SLA, CMDB, Inventory, Software Licenses, and Knowledge workflows.',
    bullets: [
      'All state transitions execute server-side in FastAPI repositories under active tenant RLS context.',
      'Change Requests separate Standard, Normal, and Emergency types with explicit CAB seat voting.',
      'Service Requests enforce sequential approver assignments and fulfillment completion steps.',
    ],
    repoDocPath: 'docs/api/api-v1-reference.md',
  },
  {
    id: 'administration',
    category: 'Security & Identity',
    title: 'Administration & Multi-Tenancy',
    summary:
      'Governance tools exclusive to Super Admin sessions for tenant onboarding, per-module availability toggles, SLA policy customization, and portal branding.',
    bullets: [
      'Organizations isolated via PostgreSQL 16 Row-Level Security using non-superuser database roles.',
      'Module toggles (enabled_modules) immediately gate UI navigation and backend endpoints.',
      'Portal branding allows separate workspace names/subtitles while preserving SCRIBBLE-IT platform attribution.',
    ],
    repoDocPath: 'docs/deployment/production-cloud-guide.md',
  },
  {
    id: 'api-integration',
    category: 'Developers & Extensibility',
    title: 'REST API & Integrations',
    summary:
      'Stateless REST API at /api/v1 using standardized Pydantic schemas, structured error envelopes, signed webhooks, Google Workspace adapters, and Twilio CTI.',
    bullets: [
      'Shared @scribble-it/api-client abstracts fetch transport, Bearer injection, X-Organization-ID headers, and single-flight token refresh.',
      'Outbound webhooks undergo SSRF checks blocking loopback, link-local, RFC1918, and cloud metadata IPs.',
      'Inbound webhooks enforce HMAC signature checks and replay-protection timestamp windows.',
    ],
    repoDocPath: 'docs/api/api-v1-reference.md',
  },
  {
    id: 'security',
    category: 'Security & Identity',
    title: 'Security Architecture',
    summary:
      'Defense-in-depth engineering model covering credential storage, network boundaries, append-only auditability, and advisory-only AI guardrails.',
    bullets: [
      'Password storage uses Argon2id; sensitive integration OAuth/API secrets are encrypted at rest with Fernet.',
      'Append-only audit tables revoke UPDATE and DELETE database privileges on compliance history.',
      'AI endpoints operate behind backend-only keys with organization daily quotas and return requiresHumanApproval: true.',
      'Cross-platform desktop/mobile builds enforce HTTPS (except local loopback testing) and scrub untrusted deep-link query params.',
    ],
    repoDocPath: 'security_spec.md',
  },
  {
    id: 'troubleshooting',
    category: 'Operations & Setup',
    title: 'Troubleshooting',
    summary:
      'Diagnose common setup, CORS, WebView, keyring/Secret Service, and Android network connectivity issues quickly.',
    bullets: [
      'Verify backend readiness via GET /api/v1/health/ready (checks non-superuser Postgres role + Redis connectivity).',
      'On Linux desktop, ensure gnome-keyring-daemon or KWallet is active and libwebkit2gtk-4.1-0 is installed.',
      'On Android emulator targeting a host backend on port 8000, use http://10.0.2.2:8000 (localhost resolves to emulator loopback).',
      'On unsigned Windows or macOS desktop builds, validate SHA-256 first before bypassing SmartScreen / Gatekeeper.',
    ],
    codeSnippet: `# Verify backend health & CORS\ncurl -i http://127.0.0.1:8000/api/v1/client/config\n# Run frontend + shared package test suites\nnpm run typecheck:packages && npm run test:frontend`,
    repoDocPath: 'docs/architecture/repository-audit.md',
  },
  {
    id: 'deployment',
    category: 'Deployment',
    title: 'Production Cloud Deployment',
    summary:
      'Hardened cloud rollout architecture featuring Nginx TLS termination, multi-replica stateless FastAPI containers, async retry workers, managed Postgres, and Prometheus metrics.',
    bullets: [
      'Expose /api/v1/metrics internally for Prometheus scraping (DB pool, uptime, worker heartbeats).',
      'Pin strong random secrets and rotate encryption keys cleanly via maintenance windows.',
      'Run Alembic database migrations safely prior to rolling application containers.',
    ],
    repoDocPath: 'docs/deployment/production-cloud-guide.md',
  },
  {
    id: 'self-hosting',
    category: 'Deployment',
    title: 'Self-Hosting Guide',
    summary:
      'Deploy SCRIBBLE-IT autonomously on private servers or air-gapped networks under AGPL-3.0-only with zero external vendor phone-home.',
    bullets: [
      'Full Docker Compose stack bundles frontend, FastAPI API, PostgreSQL 16, Redis 7, and async workers.',
      'Configure your own PostgreSQL backups, TLS reverse proxy, and SMTP/webhook adapters.',
      'Modifications distributed over a network must make Corresponding Source available under AGPL-3.0 terms.',
    ],
    codeSnippet: `cp .env.example .env\n# Edit secrets in .env cleanly\ndocker compose up -d\ndocker compose exec api alembic upgrade head`,
    repoDocPath: 'docs/deployment/self-hosted-guide.md',
  },
];

export const ROLE_MATRIX = [
  {
    portal: 'Super Administrator',
    scope: 'super_admin · tenants:admin · *',
    capabilities:
      'Multi-tenant provisioning, portal branding, SLA targets, module toggles, DB sync governance, full ITSM/CMDB/IAM/Audit visibility.',
  },
  {
    portal: 'IAM Officer',
    scope: 'iam · iam:manage · devices:enroll_code · audit:read',
    capabilities:
      'User/identity lifecycle, RBAC policy bindings, device enrollment code issuance, session/device revocation, audit trail inspection.',
  },
  {
    portal: 'Employee & Operations',
    scope: 'employee · incidents:write · assets:write · changes:cab_vote',
    capabilities:
      'Incident triage, service request fulfillment, problem RCA, CAB voting, CMDB mapping, workflow automation, telephony & Watchtower.',
  },
  {
    portal: 'End-User Self-Service',
    scope: 'end_user · personal records + catalog + public KB',
    capabilities:
      'Submit IT issues, order approved catalog items, view public knowledge articles and live service availability across Web & Android.',
  },
];

export interface RoadmapItem {
  phase: string;
  title: string;
  status: 'Completed' | 'In Progress' | 'Coming Soon' | 'Planned';
  summary: string;
}

export const WEBSITE_ROADMAP: RoadmapItem[] = [
  {
    phase: '01',
    title: 'Core Enterprise ITSM & CMDB Suite',
    status: 'Completed',
    summary:
      'Incidents, Service Requests, Problems, Changes & CAB, SLAs, Assets, CMDB dependency graph, Inventory, Software Licenses, and Workflows.',
  },
  {
    phase: '02',
    title: 'Centralized IAM, RBAC & PostgreSQL RLS Backend',
    status: 'Completed',
    summary:
      'FastAPI /api/v1, 50 SQLAlchemy 2.x models, Alembic migrations, PostgreSQL 16 Row-Level Security, Argon2id, JWT rotation, and append-only audit logs.',
  },
  {
    phase: '03',
    title: 'Advisory AI & Encrypted External Integrations',
    status: 'Completed',
    summary:
      'Backend-proxied Gemini advisory workflows with human-approval boundaries, Google Workspace adapters, Twilio CTI, and SSRF-safe HMAC webhooks.',
  },
  {
    phase: '04',
    title: 'Windows Desktop Application (Tauri 2)',
    status: 'Completed',
    summary:
      'Signed-hash NSIS (.exe) & WiX (.msi) installers with Windows Credential Manager storage, native alerts, and scribbleit:// deep links.',
  },
  {
    phase: '05',
    title: 'macOS Desktop Application (Tauri 2)',
    status: 'Completed',
    summary:
      'Native Apple Silicon (arm64) & Intel (x86_64) .dmg builds with Apple Keychain integration and Hardened Runtime entitlements.',
  },
  {
    phase: '06',
    title: 'Linux Desktop Application (Tauri 2)',
    status: 'Completed',
    summary:
      'Verified .deb, .rpm, and portable .AppImage packages using Freedesktop Secret Service keyring vault and WebKitGTK 4.1.',
  },
  {
    phase: '07',
    title: 'Android Native Application (React Native + Expo)',
    status: 'In Progress',
    summary:
      'Official Android application (in.njuretech.scribbleit) with SecureStore token encryption, FastAPI integration, and GitHub Release CI builds.',
  },
  {
    phase: '08',
    title: 'iOS Native Mobile Application & Store Listings',
    status: 'Coming Soon',
    summary:
      'Native iOS client leveraging existing @scribble-it/* packages and App Store / Google Play Store distribution under AGPL-3.0 Section 7.',
  },
  {
    phase: '09',
    title: 'Plugin & Extension Ecosystem',
    status: 'Planned',
    summary:
      'Community-contributed workflow packs, custom integration hooks, localization bundles, and signed package repository distribution.',
  },
];

export const WEBSITE_FAQ = [
  {
    question: 'Is SCRIBBLE-IT completely free and open source?',
    answer:
      'Yes. SCRIBBLE-IT is free and open-source software licensed under AGPL-3.0-only with an official Section 7 App Store Distribution Exception. There are no per-seat license fees, artificial enterprise tier locks, or mandatory subscriptions.',
  },
  {
    question: 'Which platforms are supported right now?',
    answer:
      'The Web application runs today across desktop and mobile browsers. Native Tauri 2 desktop installers are published on GitHub Releases for Windows (.exe / .msi), macOS (Apple Silicon & Intel .dmg), and Linux (.deb / .rpm / .AppImage). The native Android application is built in mobile/android with CI release delivery, while iOS remains Coming Soon.',
  },
  {
    question: 'Can AI execute governance actions or auto-approve tickets?',
    answer:
      'No. AI services (incident triage, change risk review checklists, knowledge drafting, and ITSM Copilot) are strictly advisory and proxy through authenticated backend routes with organization quotas and audit logging. Humans must review and explicitly execute every approval, CAB vote, IAM assignment, and governance change.',
  },
  {
    question: 'How is multi-organization data isolation enforced?',
    answer:
      'Backend database transactions set PostgreSQL Row-Level Security (RLS) tenant session variables using non-superuser roles alongside server-verified JWT organization claims and explicit RBAC permission checks—blocking cross-tenant access even at the SQL layer.',
  },
  {
    question: 'How should organizations verify downloaded installers?',
    answer:
      'Download exclusively from official GitHub Release assets linked on the Downloads page and validate the published SHA-256 checksum (PowerShell Get-FileHash on Windows, shasum -a 256 on macOS, or sha256sum on Linux) before installing.',
  },
  {
    question: 'How can teams self-host SCRIBBLE-IT?',
    answer:
      'Clone the repository, configure your backend environment secrets (.env), and deploy via Docker Compose or container orchestration with PostgreSQL 16 and Redis 7. Full runbooks are included inside docs/deployment/.',
  },
];
