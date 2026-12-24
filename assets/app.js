(function () {
  const DATA = window.GCI_SCHEMA_DATA;
  if (!DATA) {
    document.getElementById('schemaContainer').innerHTML =
      '<div class="prose-card"><h2>Error loading schema data</h2><p>Could not load <code>assets/schema-data.js</code>.</p></div>';
    return;
  }

  // State
  let currentView = 'schema';
  let activeModuleFilter = 'all';
  let searchQuery = '';
  let showAuditCols = false;
  let activeDiagramId = 'core';
  let diagramZoom = 1;

  // All valid table IDs for FK cross-linking
  const tableIdSet = new Set();
  let totalColumnsCount = 0;
  let coreTablesCount = 0;
  let additionalTablesCount = 0;
  DATA.modules.forEach((m) => {
    const isAdd = m.isAdditional || m.number === 6;
    if (isAdd) additionalTablesCount += m.tables.length;
    else coreTablesCount += m.tables.length;
    m.tables.forEach((t) => {
      tableIdSet.add(t.id);
      totalColumnsCount += t.columns.length;
    });
  });

  // Focused Module ER Diagrams + Core Blueprint + Full Master ER Diagram
  const DIAGRAMS = [
    {
      id: 'core',
      label: 'Core Scope Blueprint (47 Tables)',
      title: 'Core Phase-1 Platform Blueprint — Modules 1 to 5 Only (47 Tables)',
      code: `erDiagram
    users ||--o| user_details : "has_profile_details"
    users ||--o| user_account_statuses : "current_status"
    users ||--o{ user_roles : "assigned"
    roles ||--o{ user_roles : "granted_to"
    users ||--o{ user_preferences : "configures"
    roles ||--o{ user_preferences : "scopes_persona"
    institutes ||--o{ user_details : "affiliates"
    master_programs |o--o{ user_details : "scopes_program"
    institutes ||--o{ institute_preferences : "configures"
    institutes ||--o{ master_programs : "offers"
    institutes ||--o{ cohorts : "manages"
    master_programs ||--o{ cohorts : "groups"
    users ||--o| mentee_profiles : "mentee_identity"
    master_programs ||--o{ mentee_profiles : "enrolls"
    cohorts ||--o{ mentee_profiles : "contains"
    users ||--o| mentor_profiles : "mentor_identity"
    mentor_profiles ||--o| mentor_admin_details : "internal_vetting"
    master_domains ||--o{ mentor_domains : "categorizes"
    mentor_profiles ||--o{ mentor_domains : "specializes_in"
    services ||--o{ mentor_services : "configures"
    services ||--o{ service_pricing : "prices"
    mentor_profiles ||--o{ mentor_services : "offers"
    mentor_badges ||--o{ mentor_badges_assigned : "awarded_as"
    mentor_profiles ||--o{ mentor_badges_assigned : "earns"
    users ||--o{ work_experiences : "employed_at"
    master_ic_igc_codes ||--o{ work_experiences : "classifies_industry"
    users ||--o{ educations : "studied_at"
    users ||--o{ career_transitions : "transitions"
    master_domains ||--o{ career_transitions : "targets_domain"
    users ||--o{ profile_other_details : "owns"
    users ||--o{ mentee_resumes : "versions_resumes"
    mentee_resumes |o--o{ appointment_files : "linked_to_session"
    mentor_profiles ||--o{ mentor_availability_rules : "weekly_ist_slots"
    services ||--o{ service_contexts : "specializes"
    service_contexts ||--o{ service_context_scopes : "shared_across"
    institutes ||--o{ service_context_scopes : "allowed_institute"
    master_programs ||--o{ service_context_scopes : "optional_program"
    cohorts ||--o{ service_context_scopes : "optional_cohort"
    services ||--o{ appointments : "books"
    service_contexts ||--o{ appointments : "contextualizes"
    users ||--o{ appointments : "mentee_or_mentor"
    appointments ||--o{ appointment_mentors : "assigns_mentors"
    appointments ||--o{ appointment_attendees : "group_roster"
    appointments ||--o| chat_threads : "session_chat"
    chat_threads ||--o{ chat_messages : "contains"
    appointments ||--o{ appointment_files : "attaches"
    service_contexts ||--o{ context_feedback_fields : "configures_fields"
    master_feedback_fields ||--o{ context_feedback_fields : "canonical_slug"
    master_programs ||--o{ context_feedback_fields : "program_specific_field"
    appointments ||--o| evaluations : "evaluates"
    evaluations ||--o{ evaluation_responses : "answers"
    context_feedback_fields ||--o{ evaluation_responses : "answered_field"
    evaluations ||--o| evaluation_red_flags : "iso_isolated_escalation"
    appointments ||--o{ reflections : "candidate_feedback"
    users ||--o{ payments : "pays"
    appointments ||--o{ payments : "checkout_attempts"
    appointments ||--o| mentor_payouts : "triggers_settlement"
    mentor_profiles ||--o{ mentor_session_commitments : "commits_before_day"
    mentor_session_commitments ||--o{ mentor_payouts : "settled_by"
    mentor_profiles ||--o{ mentor_payouts : "receives_payout"
    mentor_profiles ||--o{ mentor_expenses : "claims"
    appointments ||--o{ notifications_log : "triggers_reminders"`
    },
    {
      id: 'm1',
      label: 'M1: Identity & Multi-Tenancy',
      title: 'Module 1 — Identity, RBAC, Dynamic Preferences & B2B Tenants (10 Tables)',
      code: `erDiagram
    users ||--o| user_details : "has_profile_details"
    users ||--o| user_account_statuses : "current_status (1:1)"
    users ||--o{ user_roles : "assigned"
    roles ||--o{ user_roles : "granted_to"
    users ||--o{ user_preferences : "configures_jsonb"
    roles ||--o{ user_preferences : "scopes_persona"
    institutes ||--o{ user_details : "affiliates"
    master_programs |o--o{ user_details : "scopes_program"
    institutes ||--o{ institute_preferences : "configures_policies"
    institutes ||--o{ master_programs : "offers"
    institutes ||--o{ cohorts : "manages"
    master_programs ||--o{ cohorts : "groups"`
    },
    {
      id: 'm2',
      label: 'M2: Profiles, Vetting & Availability',
      title: 'Module 2 — Profiles, Internal Admin Vetting, Taxonomies, Pricing, Badges, IST Availability & Resumes (17 Tables)',
      code: `erDiagram
    users ||--o| mentee_profiles : "mentee_identity"
    master_programs ||--o{ mentee_profiles : "enrolls"
    cohorts ||--o{ mentee_profiles : "contains"
    users ||--o| mentor_profiles : "mentor_identity"
    mentor_profiles ||--o| mentor_admin_details : "isolated_ops_vetting"
    master_domains ||--o{ mentor_domains : "categorizes"
    mentor_profiles ||--o{ mentor_domains : "specializes_in (max 5 + Others)"
    services ||--o{ service_pricing : "standalone_pricing (SMALLINT 1..4)"
    services ||--o{ mentor_services : "configures (SMALLINT 1..4)"
    mentor_profiles ||--o{ mentor_services : "offers"
    mentor_badges ||--o{ mentor_badges_assigned : "awarded_as"
    mentor_profiles ||--o{ mentor_badges_assigned : "earns"
    users ||--o{ work_experiences : "employed_at"
    master_ic_igc_codes ||--o{ work_experiences : "semantic_search_ic_igc"
    users ||--o{ educations : "studied_at"
    users ||--o{ career_transitions : "x_to_y_transitions"
    master_domains ||--o{ career_transitions : "fresher_target_domain"
    users ||--o{ profile_other_details : "portfolio_items"
    users ||--o{ mentee_resumes : "multi_version_resumes"
    mentor_profiles ||--o{ mentor_availability_rules : "weekly_ist_slots"`
    },
    {
      id: 'm3',
      label: 'M3: Appointments, Chat & Reflections',
      title: 'Module 3 — Appointments (1:1 & Multi-Mentor Group), Chat, Files & Reflections (7 Tables)',
      code: `erDiagram
    services ||--o{ appointments : "books (SMALLINT)"
    service_contexts ||--o{ appointments : "contextualizes"
    users ||--o{ appointments : "mentee_or_mentor"
    appointments ||--o{ appointment_mentors : "multi_mentor_group_hosts"
    users ||--o{ appointment_mentors : "co_hosts"
    appointments ||--o{ appointment_attendees : "group_webinar_roster"
    users ||--o{ appointment_attendees : "attends"
    appointments ||--o| chat_threads : "session_chat"
    users ||--o{ chat_threads : "direct_dm"
    chat_threads ||--o{ chat_messages : "messages"
    appointments ||--o{ appointment_files : "resume_versions"
    appointments ||--o{ reflections : "candidate_review"`
    },
    {
      id: 'm4',
      label: 'M4: Dynamic Rubrics & Evaluations',
      title: 'Module 4 — Dynamic Multi-Institute & Program-Scoped Rubrics & Evaluations (7 Tables)',
      code: `erDiagram
    services ||--o{ service_contexts : "specializes"
    service_contexts ||--o{ service_context_scopes : "shared_across_institutes"
    institutes ||--o{ service_context_scopes : "allowed_institute"
    master_programs ||--o{ service_context_scopes : "optional_program"
    cohorts ||--o{ service_context_scopes : "optional_cohort"
    service_contexts ||--o{ context_feedback_fields : "dynamic_form_fields"
    master_feedback_fields ||--o{ context_feedback_fields : "canonical_slug"
    institutes ||--o{ context_feedback_fields : "institute_override"
    master_programs ||--o{ context_feedback_fields : "program_override"
    cohorts ||--o{ context_feedback_fields : "cohort_override"
    appointments ||--o| evaluations : "evaluates"
    service_contexts ||--o{ evaluations : "evaluated_under"
    evaluations ||--o{ evaluation_responses : "dynamic_answers"
    context_feedback_fields ||--o{ evaluation_responses : "field_config"
    master_feedback_fields ||--o{ evaluation_responses : "competency_analytics"
    evaluations ||--o| evaluation_red_flags : "iso_isolated_escalation"`
    },
    {
      id: 'm5',
      label: 'M5: Finance, Notifications & Sync',
      title: 'Module 5 — Candidate Payments, Session Commitments, Mentor Payouts, Expenses, Notifications & Memgraph Outbox (6 Tables)',
      code: `erDiagram
    users ||--o{ payments : "checkout_attempts"
    appointments ||--o{ payments : "paid_for"
    mentor_profiles ||--o{ mentor_session_commitments : "pre_day_promise"
    institutes ||--o{ mentor_session_commitments : "campus_drive"
    mentor_session_commitments ||--o{ mentor_payouts : "settled_via"
    appointments ||--o| mentor_payouts : "per_session_or_group"
    mentor_profiles ||--o{ mentor_payouts : "beneficiary"
    institutes ||--o{ mentor_payouts : "campus_day_rate"
    mentor_profiles ||--o{ mentor_expenses : "travel_claims"
    institutes ||--o{ mentor_expenses : "campus_visit"
    users ||--o{ notifications_log : "receives"
    appointments ||--o{ notifications_log : "idempotent_12h_30m_reminders"`
    },
    {
      id: 'm6',
      label: 'Additional: Backup & Phase-2 (27)',
      title: 'Section 6 — Additional Tables: SAF/CDP, Legacy Resources, Transcripts, Offline Feedbacks, Quizzes & CMS (27 Tables)',
      code: `erDiagram
    users ||--o{ saf_forms : "self_assessment"
    users ||--o{ cdp_candidate_goals : "selects_goal"
    cdp_master_goals ||--o{ cdp_candidate_goals : "master_goal"
    cdp_master_goals ||--o{ cdp_plans : "organizes"
    cdp_categories ||--o{ cdp_plans : "categorizes"
    users ||--o{ cdp_plans : "action_items"
    cdp_master_goals ||--o{ cdp_sample_plans : "templates"
    cdp_categories ||--o{ cdp_sample_plans : "template_category"
    users ||--o{ candidate_one_to_one_resources : "personal_drive_links"
    appointments ||--o{ candidate_one_to_one_resources : "session_recording"
    cohorts ||--o{ candidate_resources : "cohort_materials"
    appointments ||--o| session_transcripts : "speech_to_text"
    appointments ||--o{ session_insights : "ai_jsonb_insights"
    users ||--o{ gd_feedbacks : "gd_rubric_scores"
    mentor_profiles ||--o{ workshop_feedbacks : "qr_workshop_rating"
    users ||--o{ resume_scores : "excel_resume_scores"
    questionbank_domains ||--o{ questionbank_questions : "domain"
    questionbank_categories ||--o{ questionbank_questions : "category"
    quiz_topics ||--o{ quiz_topic_institutes : "assigned_to"
    cohorts ||--o{ quiz_topic_institutes : "unlocks_quiz"
    quiz_topics ||--o{ quiz_questions : "contains"
    quiz_questions ||--o{ quiz_answers : "answer_choices"
    quiz_questions ||--o{ quiz_candidate_responses : "answered_in"
    quiz_answers ||--o{ quiz_candidate_responses : "selected_option"
    users ||--o{ quiz_candidate_responses : "submits"
    users ||--o{ quiz_candidate_scores : "earns_score"`
    },
    {
      id: 'master',
      label: 'Full 74-Table Blueprint',
      title: 'Complete End-to-End Entity Relationship Blueprint Including Additional Tables (74 Tables)',
      code: DATA.masterMermaid
    }
  ];

  // Utility: HTML Escape & Search Highlight
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlight(str) {
    const clean = esc(str);
    if (!searchQuery) return clean;
    const escapedQ = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return clean.replace(new RegExp(`(${escapedQ})`, 'gi'), '<mark>$1</mark>');
  }

  // Theme Setup
  const htmlEl = document.documentElement;
  const savedTheme = localStorage.getItem('gci_docs_theme') || 'dark';
  setTheme(savedTheme, false);

  function setTheme(theme, rerenderMermaid = true) {
    htmlEl.setAttribute('data-theme', theme);
    localStorage.setItem('gci_docs_theme', theme);
    document.getElementById('themeIcon').textContent = theme === 'dark' ? '☀' : '☾';
    if (window.mermaid) {
      window.mermaid.initialize({
        startOnLoad: false,
        theme: theme === 'dark' ? 'dark' : 'default',
        securityLevel: 'loose',
        er: { useMaxWidth: false }
      });
      if (rerenderMermaid && currentView === 'diagrams') {
        renderActiveDiagram();
      }
    }
  }

  document.getElementById('themeToggle').addEventListener('click', () => {
    const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next, true);
  });

  // Hero Stats
  document.getElementById('navTotalCount').textContent = DATA.totalTables;
  document.getElementById('heroStats').innerHTML = `
    <div class="stat-box"><div class="stat-num">${coreTablesCount}</div><div class="stat-lbl">Core Scope</div></div>
    <div class="stat-box"><div class="stat-num">${additionalTablesCount}</div><div class="stat-lbl">Additional / As-Is</div></div>
    <div class="stat-box"><div class="stat-num">${DATA.totalTables}</div><div class="stat-lbl">Total Tables</div></div>
  `;

  // Render Sidebar Module Tree
  function renderTreeGroup(mods) {
    return mods
      .map((m) => {
        const isAdd = m.isAdditional || m.number === 6;
        const prefix = isAdd ? 'Additional Tables' : `M${m.number}. ${m.title.split('(')[0].trim()}`;
        return `
      <div class="mod-tree-item">
        <button class="mod-tree-btn" data-mod-toggle="${m.id}">
          <span>${esc(prefix)}</span>
          <span class="nav-count">${m.tables.length}</span>
        </button>
        <div class="mod-tree-list ${m.number > 2 ? 'hidden' : ''}" id="tree-${m.id}">
          ${m.tables
            .map(
              (t) =>
                `<a href="#table-${esc(t.id)}" class="tbl-nav-link" data-jump-table="${esc(t.id)}">${esc(t.name)}</a>`
            )
            .join('')}
        </div>
      </div>
    `;
      })
      .join('');
  }

  function renderSidebarTree() {
    const coreMods = DATA.modules.filter((m) => !(m.isAdditional || m.number === 6));
    const addMods = DATA.modules.filter((m) => m.isAdditional || m.number === 6);
    const coreContainer = document.getElementById('sidebarModuleTree');
    const addContainer = document.getElementById('sidebarAdditionalTree');
    coreContainer.innerHTML = renderTreeGroup(coreMods);
    if (addContainer) addContainer.innerHTML = renderTreeGroup(addMods);

    document.querySelectorAll('[data-mod-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const list = document.getElementById('tree-' + btn.dataset.modToggle);
        list.classList.toggle('hidden');
      });
    });

    document.querySelectorAll('[data-jump-table]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        jumpToTable(link.dataset.jumpTable);
        closeMobileSidebar();
      });
    });
  }

  // Render Module Filter Pills
  function renderFilterPills() {
    const shortLabels = {
      1: 'M1 · Identity & RBAC',
      2: 'M2 · Profiles & Catalogs',
      3: 'M3 · Operations & Chat',
      4: 'M4 · Dynamic Rubrics',
      5: 'M5 · Finance & Sync',
      6: 'Additional · Backup & Phase-2'
    };
    const wrap = document.getElementById('moduleFilterPills');
    let html = `<button class="filter-pill ${activeModuleFilter === 'all' ? 'active' : ''}" data-mod-filter="all">All Tables (${DATA.totalTables})</button>`;
    html += `<button class="filter-pill ${activeModuleFilter === 'core' ? 'active' : ''}" data-mod-filter="core">Core Scope Only (${coreTablesCount})</button>`;
    DATA.modules.forEach((m) => {
      const active = String(activeModuleFilter) === String(m.number) ? 'active' : '';
      html += `<button class="filter-pill ${active}" data-mod-filter="${m.number}">${shortLabels[m.number] || 'M' + m.number} (${m.tables.length})</button>`;
    });
    wrap.innerHTML = html;

    wrap.querySelectorAll('[data-mod-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeModuleFilter = btn.dataset.modFilter;
        renderFilterPills();
        renderSchema();
        document.getElementById('contentScroll').scrollTop = 0;
      });
    });
  }

  // Parse FK string into clickable target table link
  function formatForeignKey(fkStr) {
    if (!fkStr || fkStr === '—' || fkStr === '-') return '<span style="color:var(--text-muted)">—</span>';
    const match = fkStr.match(/^([a-z0-9_]+)\(([^)]+)\)(.*)$/i);
    if (match) {
      const targetTable = match[1];
      const targetCol = match[2];
      const cascade = match[3].trim();
      const linkHtml = tableIdSet.has(targetTable)
        ? `<a href="#table-${esc(targetTable)}" class="fk-link" data-fk-jump="${esc(targetTable)}">${highlight(targetTable)}(${esc(targetCol)})</a>`
        : `<span class="mono">${highlight(targetTable)}(${esc(targetCol)})</span>`;
      return linkHtml + (cascade ? `<span class="fk-cascade">${esc(cascade)}</span>` : '');
    }
    return `<span class="mono" style="font-size:11.5px">${highlight(fkStr)}</span>`;
  }

  // Check if table matches search query
  function tableMatchesSearch(t) {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    if (t.name.toLowerCase().includes(q)) return true;
    if ((t.why || '').toLowerCase().includes(q)) return true;
    if ((t.subtitle || '').toLowerCase().includes(q)) return true;
    return t.columns.some(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.type.toLowerCase().includes(q) ||
        c.purpose.toLowerCase().includes(q) ||
        c.legacy.toLowerCase().includes(q) ||
        c.fk.toLowerCase().includes(q)
    );
  }

  // Render Schema Cards
  function renderSchema() {
    const container = document.getElementById('schemaContainer');
    let visibleTables = 0;
    let html = '';

    DATA.modules.forEach((mod) => {
      const isAdd = mod.isAdditional || mod.number === 6;
      if (activeModuleFilter === 'core' && isAdd) return;
      if (activeModuleFilter !== 'all' && activeModuleFilter !== 'core' && String(mod.number) !== String(activeModuleFilter)) {
        return;
      }

      const matchingTables = mod.tables.filter(tableMatchesSearch);
      if (matchingTables.length === 0) return;

      visibleTables += matchingTables.length;
      const badgeLabel = isAdd ? 'ADDITIONAL · BACKUP & AS-IS' : `CORE MODULE ${mod.number}`;

      html += `
        <div class="module-block" id="mod-block-${mod.number}">
          <div class="module-header">
            <div class="module-title-wrap">
              <span class="module-num-badge">${badgeLabel}</span>
              <h2>${esc(mod.title)}</h2>
            </div>
            <span class="meta-pill">${matchingTables.length} tables</span>
          </div>
      `;

      matchingTables.forEach((tbl) => {
        const nonAuditCols = tbl.columns.filter((c) => !c.isAudit);
        const visibleCols = showAuditCols ? tbl.columns : nonAuditCols;
        const pkCol = tbl.columns.find((c) => /PRIMARY KEY|Composite PK/i.test(c.constraints) || /Composite PK/i.test(c.purpose));
        const pkLabel = pkCol ? `PK: ${pkCol.name} (${pkCol.type})` : 'PK: UUID';

        html += `
          <article class="table-card" id="table-${esc(tbl.id)}">
            <div class="table-card-header">
              <div class="table-name-group">
                <span class="sec-num">${esc(tbl.number)}</span>
                <h3 class="table-name">${highlight(tbl.name)}</h3>
                <button class="anchor-btn" data-copy-anchor="${esc(tbl.id)}" title="Copy link to ${esc(tbl.name)}">#</button>
              </div>
              <div class="table-badges">
                ${isAdd ? '<span class="meta-pill" style="border-color:rgba(245,158,11,0.45);color:#fbbf24;">Backup / As-Is</span>' : '<span class="meta-pill" style="border-color:rgba(16,185,129,0.4);color:#34d399;">Core Scope</span>'}
                <span class="meta-pill">${esc(pkLabel)}</span>
                <span class="meta-pill">${tbl.columns.length} columns</span>
              </div>
            </div>

            ${
              tbl.why || tbl.subtitle
                ? `<div class="why-panel">
                    <span class="why-label">Why It Exists</span>
                    <div>${highlight(tbl.why || tbl.subtitle)}</div>
                  </div>`
                : ''
            }

            <div class="schema-table-wrap">
              <table class="schema-table">
                <thead>
                  <tr>
                    <th>Column Name</th>
                    <th>Type</th>
                    <th>Defaults &amp; Constraints</th>
                    <th>Foreign Key</th>
                    <th>What It Stores &amp; Business Logic</th>
                    <th>Legacy MySQL Source</th>
                  </tr>
                </thead>
                <tbody>
                  ${visibleCols
                    .map((col) => {
                      const isPk = /PRIMARY KEY/i.test(col.constraints) || /Composite PK/i.test(col.purpose);
                      const isFk = col.fk && col.fk !== '—' && col.fk !== '-';
                      const isUq = /\bUNIQUE\b/i.test(col.constraints);
                      const isNull = /^yes$/i.test(col.nullable);
                      const isNewLegacy = /^\*?(New|Computed)/i.test(col.legacy);

                      return `
                        <tr class="${col.isAudit ? 'audit-row' : ''}">
                          <td class="col-name-cell">
                            <div class="col-name-wrap">
                              <span class="col-name">${highlight(col.name)}</span>
                              ${isPk ? '<span class="tag tag-pk">PK</span>' : ''}
                              ${isFk ? '<span class="tag tag-fk">FK</span>' : ''}
                              ${isUq ? '<span class="tag tag-uq">UQ</span>' : ''}
                              ${isNull ? '<span class="tag tag-null">NULL</span>' : '<span class="tag tag-req">NOT NULL</span>'}
                            </div>
                          </td>
                          <td><span class="type-badge">${highlight(col.type)}</span></td>
                          <td class="constraints-cell">
                            ${
                              col.constraints && col.constraints !== '—'
                                ? `<span class="constraint-code">${highlight(col.constraints)}</span>`
                                : '<span style="color:var(--text-muted)">—</span>'
                            }
                          </td>
                          <td>${formatForeignKey(col.fk)}</td>
                          <td class="purpose-cell">${highlight(col.purpose)}</td>
                          <td>
                            <span class="legacy-chip ${isNewLegacy ? 'is-new' : ''}">${highlight(col.legacy)}</span>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>

            <div class="table-card-footer">
              <span>
                ${
                  tbl.constraintNote
                    ? `<strong>Table Constraint:</strong> <code>${esc(tbl.constraintNote)}</code>`
                    : 'Includes auto-managed UTC triggers on <code>created_at</code> &amp; <code>updated_at</code>.'
                }
              </span>
              ${
                !showAuditCols
                  ? '<span>+ 4 UTC Audit Columns (<code>created_by</code>, <code>created_at</code>, <code>updated_by</code>, <code>updated_at</code>)</span>'
                  : '<span>Showing all columns including UTC audit trail</span>'
              }
            </div>
          </article>
        `;
      });

      html += `</div>`;
    });

    if (visibleTables === 0) {
      html = `
        <div class="prose-card" style="text-align:center;padding:48px 24px;">
          <h3>No matching tables or columns found</h3>
          <p>No tables matched "<strong>${esc(searchQuery)}</strong>". Try clearing the search or switching module filters.</p>
        </div>
      `;
    }

    container.innerHTML = html;
    document.getElementById('filterStatus').textContent = `Showing ${visibleTables} of ${DATA.totalTables} tables`;

    // Attach FK jump handlers
    container.querySelectorAll('[data-fk-jump]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        jumpToTable(a.dataset.fkJump);
      });
    });

    // Attach copy anchor link handlers
    container.querySelectorAll('[data-copy-anchor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = `${window.location.origin}${window.location.pathname}#table-${btn.dataset.copyAnchor}`;
        navigator.clipboard?.writeText(url);
        window.history.replaceState(null, '', `#table-${btn.dataset.copyAnchor}`);
        btn.textContent = '✓';
        setTimeout(() => (btn.textContent = '#'), 1200);
      });
    });
  }

  function jumpToTable(tableId) {
    if (currentView !== 'schema') {
      switchView('schema');
    }
    let targetEl = document.getElementById('table-' + tableId);
    if (!targetEl && (activeModuleFilter !== 'all' || searchQuery !== '')) {
      activeModuleFilter = 'all';
      searchQuery = '';
      document.getElementById('globalSearch').value = '';
      document.getElementById('searchClear').classList.add('hidden');
      renderFilterPills();
      renderSchema();
      targetEl = document.getElementById('table-' + tableId);
    }
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      targetEl.classList.add('highlight-flash');
      window.history.replaceState(null, '', '#table-' + tableId);
      setTimeout(() => targetEl.classList.remove('highlight-flash'), 1800);
    }
  }

  // Switch Documentation Views
  function switchView(viewName) {
    currentView = viewName;
    ['schema', 'diagrams', 'rubrics', 'overview', 'audit'].forEach((v) => {
      const sec = document.getElementById('view' + v.charAt(0).toUpperCase() + v.slice(1));
      const nav = document.querySelector(`[data-view="${v}"]`);
      if (v === viewName) {
        sec.classList.remove('hidden');
        nav?.classList.add('active');
      } else {
        sec.classList.add('hidden');
        nav?.classList.remove('active');
      }
    });

    const filterBar = document.getElementById('filterBar');
    if (viewName === 'schema') {
      filterBar.classList.remove('hidden');
    } else {
      filterBar.classList.add('hidden');
    }

    document.getElementById('contentScroll').scrollTop = 0;

    if (viewName === 'diagrams') {
      renderDiagramTabs();
      renderActiveDiagram();
    }
  }

  document.querySelectorAll('[data-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
      closeMobileSidebar();
    });
  });

  // Search Input & Keyboard Shortcut
  const searchInput = document.getElementById('globalSearch');
  const searchClear = document.getElementById('searchClear');

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    searchClear.classList.toggle('hidden', !searchQuery);
    if (currentView !== 'schema') switchView('schema');
    renderSchema();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    searchClear.classList.add('hidden');
    renderSchema();
    searchInput.focus();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
  });

  // Audit Toggle
  document.getElementById('toggleAuditCols').addEventListener('change', (e) => {
    showAuditCols = e.target.checked;
    renderSchema();
  });

  // Diagrams Rendering & Zoom/Pan
  function renderDiagramTabs() {
    const wrap = document.getElementById('diagramTabs');
    wrap.innerHTML = DIAGRAMS.map(
      (d) =>
        `<button class="filter-pill ${d.id === activeDiagramId ? 'active' : ''}" data-diag="${d.id}">${esc(d.label)}</button>`
    ).join('');

    wrap.querySelectorAll('[data-diag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeDiagramId = btn.dataset.diag;
        diagramZoom = 1;
        updateZoomUI();
        renderDiagramTabs();
        renderActiveDiagram();
      });
    });
  }

  async function renderActiveDiagram() {
    const diag = DIAGRAMS.find((d) => d.id === activeDiagramId) || DIAGRAMS[0];
    document.getElementById('activeDiagramTitle').textContent = diag.title;
    const canvas = document.getElementById('diagramCanvas');
    canvas.innerHTML = '<div style="padding:24px;color:var(--text-secondary)">Rendering ER diagram...</div>';
    try {
      const renderId = 'mermaidSvg_' + Date.now();
      const { svg } = await window.mermaid.render(renderId, diag.code);
      canvas.innerHTML = svg;
    } catch (err) {
      canvas.innerHTML = `<pre style="color:#f87171;padding:16px">${esc(err.message || String(err))}</pre>`;
    }
  }

  function updateZoomUI() {
    document.getElementById('diagramCanvas').style.transform = `scale(${diagramZoom})`;
    document.getElementById('zoomLevel').textContent = `${Math.round(diagramZoom * 100)}%`;
  }

  document.getElementById('zoomInBtn').addEventListener('click', () => {
    diagramZoom = Math.min(2.5, +(diagramZoom + 0.2).toFixed(2));
    updateZoomUI();
  });
  document.getElementById('zoomOutBtn').addEventListener('click', () => {
    diagramZoom = Math.max(0.3, +(diagramZoom - 0.2).toFixed(2));
    updateZoomUI();
  });
  document.getElementById('zoomResetBtn').addEventListener('click', () => {
    diagramZoom = 1;
    updateZoomUI();
  });

  // Drag-to-pan on diagram viewport
  const viewport = document.getElementById('diagramViewport');
  let isDragging = false, startX = 0, startY = 0, scrollL = 0, scrollT = 0;
  viewport.addEventListener('mousedown', (e) => {
    isDragging = true;
    startX = e.pageX - viewport.offsetLeft;
    startY = e.pageY - viewport.offsetTop;
    scrollL = viewport.scrollLeft;
    scrollT = viewport.scrollTop;
  });
  window.addEventListener('mouseup', () => (isDragging = false));
  viewport.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - viewport.offsetLeft;
    const y = e.pageY - viewport.offsetTop;
    viewport.scrollLeft = scrollL - (x - startX);
    viewport.scrollTop = scrollT - (y - startY);
  });

  // Render Overview & Standards View
  function renderOverview() {
    document.getElementById('overviewContent').innerHTML = `
      <h1>Architecture Standards, Ranking Logic &amp; Scope Boundaries (v4.0)</h1>
      <p>Summary of all core architectural rules agreed across GCI team design reviews for the target PostgreSQL + Memgraph stack.</p>

      <h2>1. Global Database Standards</h2>
      <ul>
        <li><strong>System of Record (SoR):</strong> PostgreSQL is the sole canonical database. Memgraph acts as a disposable in-memory graph recommendation index synchronized asynchronously via the transactional outbox table (<code>graph_sync_outbox</code>).</li>
        <li><strong>Auto-Managed UTC Audit Trail:</strong> The standalone <code>audit_logs</code> table was removed in favor of four standardized columns on <strong>every table</strong>: <code>created_by</code>, <code>created_at</code>, <code>updated_by</code>, and <code>updated_at</code>. Timestamps use <code>TIMESTAMPTZ</code> in <strong>UTC</strong> (<code>DEFAULT (now() AT TIME ZONE 'UTC')</code>) and are enforced by DB triggers—never accepted from client API payloads.</li>
        <li><strong>IST Recurring Weekly Mentor Slots:</strong> While all transactional timestamps (such as <code>appointments.session_start</code> and <code>session_end</code>) are stored in strict UTC, <code>mentor_availability_rules</code> stores recurring weekly availability windows anchored in <strong>IST (<code>Asia/Kolkata</code>)</strong> so early-morning slots never shift across midnight into the wrong weekday.</li>
        <li><strong>Constrained Multi-Value Statuses &amp; Sequences:</strong> Boolean <code>is_active</code> flags are replaced across the entire schema by explicit multi-state <code>status VARCHAR(30)</code> columns protected by PostgreSQL <code>CHECK</code> constraints. All <code>display_order</code> columns are standardized to <code>sequence INTEGER</code>.</li>
        <li><strong>Preserved Service IDs:</strong> <code>services.id</code> uses <code>SMALLINT</code> to preserve exact legacy IDs (<code>1 = Career Conversations</code>, <code>2 = Resume Reviews</code>, <code>3 = Mock Interviews</code>, <code>4 = Internship Mentoring</code>) for Operations team continuity.</li>
      </ul>

      <h2>2. Security &amp; Persona Isolation</h2>
      <ul>
        <li><strong>Identity Split:</strong> <code>users</code> holds pure authentication credentials; <code>user_details</code> holds display attributes and B2B <code>institute_id</code>; <code>user_account_statuses</code> holds current lifecycle state (1 row per user).</li>
        <li><strong>Mentor Vetting Isolation:</strong> Confidential Operations vetting columns (<code>approval_status</code>, <code>mentor_tier</code>, <code>do_not_use</code>, <code>search_keywords</code>, <code>internal_rank_score</code>, <code>admin_comments</code>) are physically separated into <code>mentor_admin_details</code> so public/mentor profile queries on <code>mentor_profiles</code> cannot leak internal evaluations.</li>
        <li><strong>Red Flag &amp; Per-Field Visibility Isolation:</strong> Disciplinary student red flags live in a physically separate table (<code>evaluation_red_flags</code>) per ISO/IEC 27001 Defense-in-Depth so student serializers have zero read access, while stakeholder-specific fields (like <code>feedback_to_company</code> in Internship Session 3) are filtered dynamically via <code>context_feedback_fields.is_visible_to_student</code>.</li>
        <li><strong>100% DB-Driven Multi-Institute &amp; Program Rubrics:</strong> Custom contexts can be shared across multiple institutes or academic programs via <code>service_context_scopes</code>, and program-specific questions (<code>master_programs</code>) can be added to any context via <code>context_feedback_fields</code> with zero code or DDL changes.</li>
        <li><strong>Dynamic Persona Preferences:</strong> <code>user_preferences</code> and <code>institute_preferences</code> use native <code>JSONB</code> key-value rows (storing <code>default_persona</code> and institutional policies like <code>allow_student_self_cancel</code> without cross-device session collisions).</li>
      </ul>

      <h2>3. Dynamic Mentor Ranking Formula</h2>
      <p>Replaces manual weightage tables (<code>mentor_availability_weightage</code>) with a cron-computed score stored in <code>mentor_admin_details.internal_rank_score</code> plus an optional <code>manual_rank_boost</code>:</p>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead>
            <tr><th>Component</th><th>Weight</th><th>Purpose</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Availability Score (0–100)</strong></td><td><code>45%</code></td><td>Prioritizes mentors with open bookable slots over the next 14 days over high-rated mentors with zero availability.</td></tr>
            <tr><td><strong>Bayesian Rating Score (0–100)</strong></td><td><code>35%</code></td><td>Smooths <code>average_rating</code> by <code>rating_count</code> from <code>reflections</code>; new mentors start at <code>NULL</code> rating with a neutral baseline.</td></tr>
            <tr><td><strong>Session Volume Score (0–100)</strong></td><td><code>20%</code></td><td>Rewards experienced mentors based on normalized <code>completed_sessions_count</code> milestones.</td></tr>
            <tr><td><strong>Manual Ops Boost</strong></td><td><code>Offset</code></td><td>Optional <code>manual_rank_boost</code> override for strategic placements; mentors with <code>do_not_use = true</code> or <code>is_photo_published = false</code> are excluded from public search.</td></tr>
          </tbody>
        </table>
      </div>

      <h2>4. Intentionally Excluded Legacy MySQL Tables</h2>
      <ul>
        <li><strong>35 GoWin Quiz App Tables (<code>q_*</code>):</strong> Excluded from PostgreSQL; only GoCrackIt's 6 native platform <code>quiz_*</code> tables and 3 <code>questionbank_*</code> tables are migrated.</li>
        <li><strong>WordPress Duplicate Availability (<code>wp_ea_connections</code>):</strong> 8× Cartesian expansion of <code>mentor_availability</code> across locations and services; ignored in favor of clean <code>mentor_availability</code> rows.</li>
        <li><strong>Deprecated / Unused Tables:</strong> <code>candidate_identifier_payment</code>, <code>packages_for_candidates</code>, <code>mentee_complete_data</code>, <code>mentor_interest_rating</code>, <code>mentor_mentee_onboarding_data</code>, <code>mentor_stories</code>, <code>master_industry</code> (consolidated into <code>master_ic_igc_codes</code>), and internal HR tables (<code>gci_employees</code>, <code>gci_leave_*</code>).</li>
        <li><strong>Merged Legacy Tables:</strong> <code>reflection_all</code> (merged into <code>reflections</code>), <code>mentor_availability_updation</code> (merged into seasonal fields on <code>mentor_profiles</code>), and <code>mentor_complete_data_*</code> (consolidated into <code>mentor_profiles</code>, <code>work_experiences</code>, and <code>educations</code>).</li>
      </ul>
    `;
  }

  // Render Legacy Audit & ETL Rules View
  function renderAudit() {
    document.getElementById('auditContent').innerHTML = `
      <h1>Legacy MySQL &amp; Codebase Audit — Semantic Mismatches &amp; ETL Cleanup Rules</h1>
      <p>Findings from auditing production SQL dumps (<code>GCI DB</code>) alongside the legacy Flutter (<code>lib/</code>) and Next.js (<code>gocrackit-nextjs/</code>) codebases.</p>

      <h2>1. Misleading Legacy Columns (Column Name ≠ Actual Meaning)</h2>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead>
            <tr><th>Legacy Table.Column</th><th>Assumed Meaning</th><th>Actual Data &amp; Codebase Reality</th><th>v4.0 Target Mapping</th></tr>
          </thead>
          <tbody>
            <tr><td><code>mentor.headline</code></td><td>Short 1-line tagline</td><td><strong>Full "About Me" biography</strong> (up to 7 paragraphs; bound to <code>aboutMeController</code> in Flutter <code>edit_personal_info.dart:70</code>).</td><td><code>mentor_profiles.about</code> (<code>headline</code> dropped)</td></tr>
            <tr><td><code>mentor.description</code></td><td>Mentor biography</td><td><strong>"Why I want to be a mentor"</strong> motivation essay (bound to <code>whyMentorController</code> in Flutter).</td><td><code>mentor_profiles.why_mentor</code></td></tr>
            <tr><td><code>mentor.adhoc</code></td><td>Session count</td><td>Unused <code>0.0</code> float in payment models—not a session counter.</td><td>Dropped; <code>completed_sessions_count</code> computed from <code>appointments</code></td></tr>
            <tr><td><code>mentor.location</code> vs <code>current_location</code></td><td><code>current_location</code> active</td><td>Flutter actively uses <code>mentor.location</code>; <code>current_location</code> is unreferenced in both apps.</td><td><code>mentor.location</code> → <code>mentor_profiles.current_location</code></td></tr>
            <tr><td><code>candidate_boarding.cand_identifier</code></td><td>Candidate ID</td><td>Canonical <strong>Cohort Code</strong> (e.g., <code>IIMB_EPGP_2020_21</code>).</td><td>Resolved via <code>cohorts.cohort_code</code></td></tr>
            <tr><td><code>mentor_expenses.institute</code></td><td>Institute name</td><td>Stores canonical <strong>Cohort Code</strong> (e.g., <code>IIM_Shillong_PGP1_2024_26</code>).</td><td>Resolved via <code>cohorts.cohort_code</code> → <code>institutes.id</code></td></tr>
            <tr><td><code>candidate_boarding.class</code></td><td>Class section</td><td>Stores <strong>Academic Degree / Program Code</strong> (<code>epgp</code>, <code>PGP</code>, <code>B.Tech</code>, <code>IPMX</code>).</td><td><code>master_programs.program_code</code></td></tr>
            <tr><td><code>mentor_availability.time_from / time_to</code></td><td>Time of day</td><td>Stores <code>YYYY-MM-DD</code> <strong>effective date ranges</strong> (while <code>time_start / time_end</code> store <code>HH:MM</code>).</td><td><code>effective_from DATE</code> &amp; <code>effective_to DATE</code></td></tr>
            <tr><td><code>hangouts.hangouts_link</code></td><td>Google Hangouts</td><td>Stores <strong>Google Meet URLs</strong> (<code>https://meet.google.com/...</code>) + <code>event_id</code> for Calendar API sync.</td><td><code>appointments.meeting_url</code> &amp; <code>calendar_event_id</code></td></tr>
            <tr><td><code>mentor_per_day_sessions</code></td><td>Daily booking throttle</td><td>Actually a <strong>B2B On-Campus Flat Day-Rate Payout Ledger</strong> (e.g., 13 sessions for ₹8,000 flat fee).</td><td><code>mentor_payouts</code> (<code>payout_type = 'campus_day_rate'</code>)</td></tr>
          </tbody>
        </table>
      </div>

      <h2>2. How Legacy Rubrics Unpivot into the Dynamic Form Engine</h2>
      <ul>
        <li><strong><code>mock_interview_context</code> + Context Parameters Sheet (23 Active Contexts)</strong> → Migrates into <code>service_contexts</code> (deduplicating <code>Supplay Chain / Operations</code> and migrating deprecated <code>HR</code> rows into <code>Human Resources</code>). Custom B2B contexts map to multiple institutes/programs via <code>service_context_scopes</code>.</li>
        <li><strong><code>feedback_categories</code> (42 rows) + Canonical Slugs</strong> → Normalizes into <code>master_feedback_fields</code> with clean typo-fixed slugs (<code>domain_or_industry_knowledge</code>, <code>business_acumen_and_strategic_thinking</code>, <code>suggestions</code>, <code>project_usefulness</code>) paired with <code>legacy_field_name</code> for automated 1:1 ETL lookup.</li>
        <li><strong><code>feedback_fields</code> (24 rows) + Context Parameters Sheet</strong> → Unpacks into <code>context_feedback_fields</code> storing context-specific <code>label</code>, <code>explanation</code>, <code>button_type</code> (<code>option_button</code>, <code>dropdown</code>, <code>textarea</code>, <code>checkbox</code>), <code>options_config</code> JSONB (<code>1..4</code> weights or <code>Yes/No</code>), <code>is_visible_to_student</code>, and optional <code>institute_id</code> / <code>program_id</code> / <code>cohort_id</code> question overrides.</li>
        <li><strong><code>feedbacks</code> (59 wide columns)</strong> → Submission metadata maps to <code>evaluations</code>; all non-red-flag ratings, dropdowns, and text areas (including <code>action_point</code>, <code>overall_fit</code>, and SIEP fields) unpivot into <code>evaluation_responses</code>; confidential <code>red_flag</code> and <code>red_flag_comment</code> isolate into <code>evaluation_red_flags</code>.</li>
      </ul>

      <h2>3. Critical ETL Data Sanitization Rules</h2>
      <ol>
        <li><strong>Multi-File Splitting (<code>appointment_files.file_name</code>):</strong> Contains semicolon-delimited multiple URLs in single rows (e.g., <code>CV.pdf;Profile.docx</code>) → split on <code>;</code> into individual rows.</li>
        <li><strong>Role-Encoded Uploader (<code>appointment_files_revised.uploaded_by</code>):</strong> Stores strings like <code>'Name( Mentor )'</code> or <code>'Name( Candidate )'</code> → resolve to <code>appointments.mentor_user_id</code> or <code>mentee_user_id</code>.</li>
        <li><strong>Email-Based Joins (<code>appointment_notes</code>, <code>sa_forms</code>, <code>cd_plans</code>, <code>one_to_many_feedbacks</code>):</strong> Join via trimmed, lowercased <code>LOWER(TRIM(email))</code> against <code>users.email</code>.</li>
        <li><strong>Whitespace, Sentinels &amp; MySQL Zero-Dates:</strong> Strip trailing <code>\\n</code> newlines in <code>admin_user_identifier.email</code>, leading commas in <code>secondary_area_of_interest</code>, convert <code>'0000-00-00'</code> and <code>'0000-00-00 00:00:00'</code> to <code>NULL</code>, and treat <code>year_end = -1</code> or <code>'Present'</code> as <code>is_current = true, end_date = NULL</code>.</li>
        <li><strong>Empty Strings on Unique Columns:</strong> Convert <code>master_users.firebase_id = ''</code> to <code>NULL</code> so PostgreSQL <code>UNIQUE</code> constraints allow multiple unlinked accounts.</li>
      </ol>
    `;
  }

  // Render Dynamic Rubrics Walkthrough View (With Mock Data)
  function renderRubricsWalkthrough() {
    document.getElementById('rubricsContent').innerHTML = `
      <h1>Dynamic Multi-Institute &amp; Program-Scoped Rubrics — Walkthrough with Mock Data</h1>
      <p>
        Concrete end-to-end walkthrough of how the <strong>7 tables in Module 4</strong> work together with realistic sample rows—showing
        <strong>global contexts</strong>, <strong>multi-institute shared contexts</strong>, <strong>program-specific question overrides</strong>,
        <strong>student visibility filtering</strong>, and <strong>ISO/IEC 27001 physical red-flag isolation</strong>.
      </p>

      <h2>Scenario Setup</h2>
      <ul>
        <li><strong>Global Context:</strong> <code>Product Management</code> (<code>service_id = 3</code>) is visible to all B2C &amp; B2B students.</li>
        <li><strong>Multi-Institute Custom Context:</strong> <code>Healthcare &amp; Pharma Strategy</code> (<code>is_global = false</code>) is shared between <strong>IIM Bangalore</strong> (<code>EPGP</code> program only) and <strong>ISB</strong> (all programs).</li>
        <li><strong>Program-Specific Question:</strong> Inside <code>Product Management</code>, <strong>IIMB (EPGP)</strong> adds one extra question (<em>"Enterprise B2B SaaS GTM Strategy"</em>) seen only by IIMB EPGP mentors.</li>
        <li><strong>Live Evaluation:</strong> Mentor <strong>Rahul</strong> evaluates Student <strong>Priya</strong> (<code>appointment_id = A-101</code>, IIMB EPGP, <code>Product Management</code>) and checks <code>Is Red Flag</code>.</li>
      </ul>

      <h2>1. Contexts Catalog (<code>service_contexts</code>)</h2>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead><tr><th>id</th><th>service_id</th><th>context_code</th><th>context_name</th><th>is_global</th><th>enable_red_flag</th><th>status</th></tr></thead>
          <tbody>
            <tr><td><code>ctx-pm-01</code></td><td><code>3</code> (Mock Interview)</td><td><code>product_management</code></td><td>Product Management</td><td><code>true</code></td><td><code>true</code></td><td><code>active</code></td></tr>
            <tr><td><code>ctx-im3-02</code></td><td><code>4</code> (Internship)</td><td><code>internship_mentoring_3rd_session</code></td><td>Internship Mentoring - 3rd session</td><td><code>true</code></td><td><code>true</code></td><td><code>active</code></td></tr>
            <tr><td><code>ctx-hc-03</code></td><td><code>3</code> (Mock Interview)</td><td><code>healthcare_pharma_strategy</code></td><td>Healthcare &amp; Pharma Strategy</td><td><strong><code>false</code></strong></td><td><code>true</code></td><td><code>active</code></td></tr>
          </tbody>
        </table>
      </div>
      <p><em>Note: Deprecated legacy <code>HR</code> context is merged into <code>human_resources</code> (Human Resources) and not seeded separately.</em></p>

      <h2>2. Sharing Custom Contexts (<code>service_context_scopes</code>)</h2>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead><tr><th>id</th><th>context_id</th><th>institute_id</th><th>program_id</th><th>cohort_id</th><th>Who Sees This Context</th></tr></thead>
          <tbody>
            <tr><td><code>scp-01</code></td><td><code>ctx-hc-03</code></td><td><code>IIM Bangalore</code></td><td><strong><code>EPGP</code></strong></td><td><code>NULL</code></td><td>All batches of IIMB EPGP (hidden from PGP)</td></tr>
            <tr><td><code>scp-02</code></td><td><code>ctx-hc-03</code></td><td><code>ISB</code></td><td><code>NULL</code></td><td><code>NULL</code></td><td>All programs &amp; batches at ISB</td></tr>
          </tbody>
        </table>
      </div>

      <h2>3. Canonical Field Dictionary (<code>master_feedback_fields</code>)</h2>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead><tr><th>id</th><th>field_code</th><th>legacy_field_name</th><th>default_label</th><th>competency_group</th><th>default_button_type</th></tr></thead>
          <tbody>
            <tr><td><code>fld-cust</code></td><td><code>understand_customers_business</code></td><td><code>understand_customers_business</code></td><td>Understanding Customer's Business</td><td>Customer Focus</td><td><code>option_button</code></td></tr>
            <tr><td><code>fld-prob</code></td><td><code>problem_solving</code></td><td><code>problem_solving</code></td><td>Problem Solving Skills</td><td>Problem Solving</td><td><code>option_button</code></td></tr>
            <tr><td><code>fld-dom</code></td><td><code>domain_or_industry_knowledge</code></td><td><code>domin_or_industry_knowledge</code></td><td>Domain / Industry Knowledge</td><td>Domain Expertise</td><td><code>option_button</code></td></tr>
            <tr><td><code>fld-act</code></td><td><code>action_point</code></td><td><code>action_point</code></td><td>Action Point</td><td>Summary</td><td><code>textarea</code></td></tr>
            <tr><td><code>fld-comp</code></td><td><code>feedback_to_company</code></td><td><code>feedback_to_company</code></td><td>Any feedback for the company</td><td>SIEP</td><td><code>textarea</code></td></tr>
            <tr><td><code>fld-gtm</code></td><td><code>enterprise_b2b_gtm</code></td><td><code>NULL</code> (New)</td><td>Enterprise B2B SaaS GTM Strategy</td><td>Domain Expertise</td><td><code>option_button</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>4. Dynamic Form Builder (<code>context_feedback_fields</code>)</h2>
      <p>When Rahul opens the form for <strong>Priya (IIMB EPGP, Product Management)</strong>, the API fetches active fields matching <code>ctx-pm-01</code> and (<code>institute_id IS NULL</code> OR Priya's institute/program):</p>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead><tr><th>id</th><th>context_id</th><th>field_id</th><th>institute / program</th><th>label</th><th>button_type</th><th>options_config (JSONB)</th><th>is_visible_to_student</th><th>seq</th></tr></thead>
          <tbody>
            <tr><td><code>cf-01</code></td><td><code>ctx-pm-01</code></td><td><code>fld-cust</code></td><td><code>NULL</code> / <code>NULL</code></td><td>User/customer obsession</td><td><code>option_button</code></td><td><code>Needs Imp(1), Avg(2), Good(3), Exc(4)</code></td><td><strong><code>true</code></strong></td><td>1</td></tr>
            <tr><td><code>cf-02</code></td><td><code>ctx-pm-01</code></td><td><code>fld-prob</code></td><td><code>NULL</code> / <code>NULL</code></td><td>Problem solving skills</td><td><code>option_button</code></td><td><code>Needs Imp(1), Avg(2), Good(3), Exc(4)</code></td><td><strong><code>true</code></strong></td><td>2</td></tr>
            <tr><td><code>cf-03</code></td><td><code>ctx-pm-01</code></td><td><code>fld-gtm</code></td><td><strong><code>IIMB</code></strong> / <strong><code>EPGP</code></strong></td><td>Enterprise B2B SaaS GTM Strategy</td><td><code>option_button</code></td><td><code>Needs Imp(1), Avg(2), Good(3), Exc(4)</code></td><td><strong><code>true</code></strong></td><td>3</td></tr>
            <tr><td><code>cf-04</code></td><td><code>ctx-pm-01</code></td><td><code>fld-act</code></td><td><code>NULL</code> / <code>NULL</code></td><td>Action Point</td><td><code>textarea</code></td><td><code>null</code></td><td><strong><code>true</code></strong></td><td>4</td></tr>
            <tr><td><code>cf-05</code></td><td><code>ctx-im3-02</code></td><td><code>fld-comp</code></td><td><code>NULL</code> / <code>NULL</code></td><td>Any feedback for the company</td><td><code>textarea</code></td><td><code>null</code></td><td><strong><code>false</code></strong></td><td>12</td></tr>
          </tbody>
        </table>
      </div>

      <h2>5. Submitted Evaluation Header (<code>evaluations</code>)</h2>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead><tr><th>id</th><th>appointment_id</th><th>context_id</th><th>mentor_id</th><th>overall_score</th><th>status</th><th>submitted_at (UTC)</th></tr></thead>
          <tbody>
            <tr><td><code>eval-500</code></td><td><code>A-101</code></td><td><code>ctx-pm-01</code></td><td><code>mentor-rahul</code></td><td><strong><code>3.67</code></strong> (avg of 4, 3, 4)</td><td><code>submitted</code></td><td><code>2026-12-11T08:40:00Z</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>6. Individual Answers (<code>evaluation_responses</code>)</h2>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead><tr><th>id</th><th>evaluation_id</th><th>context_field_id</th><th>field_id</th><th>selected_option</th><th>numeric_score</th><th>text_value</th></tr></thead>
          <tbody>
            <tr><td><code>901</code></td><td><code>eval-500</code></td><td><code>cf-01</code></td><td><code>fld-cust</code></td><td><code>'Excellent'</code></td><td><code>4.00</code></td><td><code>null</code></td></tr>
            <tr><td><code>902</code></td><td><code>eval-500</code></td><td><code>cf-02</code></td><td><code>fld-prob</code></td><td><code>'Good'</code></td><td><code>3.00</code></td><td><code>null</code></td></tr>
            <tr><td><code>903</code></td><td><code>eval-500</code></td><td><code>cf-03</code></td><td><code>fld-gtm</code></td><td><code>'Excellent'</code></td><td><code>4.00</code></td><td><code>null</code></td></tr>
            <tr><td><code>904</code></td><td><code>eval-500</code></td><td><code>cf-04</code></td><td><code>fld-act</code></td><td><code>null</code></td><td><code>null</code></td><td><code>'Practice RCA &amp; B2B SaaS pricing cases.'</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>7. ISO 27001 Isolated Red Flag Vault (<code>evaluation_red_flags</code>)</h2>
      <div class="prose-table-wrap">
        <table class="prose-table">
          <thead><tr><th>id</th><th>evaluation_id</th><th>appointment_id</th><th>is_red_flag</th><th>private_notes</th><th>escalated_to_institute</th><th>status</th></tr></thead>
          <tbody>
            <tr><td><code>rf-77</code></td><td><code>eval-500</code></td><td><code>A-101</code></td><td><code>true</code></td><td><code>'Joined 20 mins late; camera off.'</code></td><td><code>false</code> (Ops approves first)</td><td><code>open</code></td></tr>
          </tbody>
        </table>
      </div>
      <ul>
        <li><strong>Student (Priya) Sees:</strong> <code>overall_score = 3.67</code>, ratings <code>cf-01..cf-03</code>, and <code>Action Point</code> (<code>cf-04</code>). Zero access to <code>evaluation_red_flags</code> or any field with <code>is_visible_to_student = false</code>.</li>
        <li><strong>GCI Ops Admin Sees:</strong> Everything above <strong>plus</strong> <code>rf-77</code>, and can flip <code>escalated_to_institute = true</code> to notify the IIMB Placement Director.</li>
      </ul>
    `;
  }

  // Mobile sidebar controls
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    sidebar.classList.toggle('open');
    backdrop.classList.toggle('open');
  });
  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    backdrop.classList.remove('open');
  }
  backdrop.addEventListener('click', closeMobileSidebar);

  // Initialize Everything
  renderSidebarTree();
  renderFilterPills();
  renderSchema();
  renderRubricsWalkthrough();
  renderOverview();
  renderAudit();

  // Deep-link hash support (#table-mentor_profiles)
  if (window.location.hash && window.location.hash.startsWith('#table-')) {
    const tId = window.location.hash.replace('#table-', '');
    setTimeout(() => jumpToTable(tId), 150);
  }
})();
