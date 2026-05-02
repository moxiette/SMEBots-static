/* ============================================================
   SMEBots — vanilla JS app
   No bundler. No minification. No external library. No CDN.
   Plain readable code, ES2018 baseline.
   ============================================================ */

'use strict';

/* ============================================================
   1. BOT CONFIGURATIONS
   Each bot defines: identity, intake questions, system prompt,
   output tabs (which deliverables to render), JSON output schema.
   ============================================================ */

var BOT_CONFIGS = {

  tpm: {
    id: 'tpm',
    emoji: '\u{1F4CB}',
    name: 'TPM Bot',
    acronymExpansion: 'Technical Program Manager (also for Project Managers, Program Managers, PMOs, and Engineering Leaders)',
    shortDescription: 'Spec to roadmap, plan, tickets, status reports',
    longDescription: 'Turn a program brief, even a rough one, into a multi-wave roadmap, a work breakdown structure, an importable ticket CSV, a polished bi-weekly status report, and a ready-to-send stakeholder email. All in seconds.',
    audienceLine: 'For TPMs, Project Managers, Program Managers, PMO leads, and Engineering Managers running multi-team programs.',
    intakeIntro: 'We will work through a short series of focused questions about your program. Answer in your own words. The bot fills intelligent defaults wherever your input is light, and you can add additional context at the end if useful.',

    guidedQuestions: [
      {
        id: 'timeline',
        label: 'When does this need to be done?',
        helper: 'Pick the closest range. The bot will refine.',
        type: 'buttons',
        required: true,
        options: [
          { value: '3 months', label: '~3 months' },
          { value: '6 months', label: '~6 months' },
          { value: '1 year', label: '~1 year' },
          { value: '18 months', label: '~18 months' },
          { value: '2+ years', label: '2+ years' }
        ]
      },
      {
        id: 'scope',
        label: 'How many distinct teams or workstreams are involved?',
        helper: 'Workstream means a team or domain owning a slice of the work (Engineering, Marketing, Legal, etc.).',
        type: 'buttons',
        required: true,
        options: [
          { value: '1-3 workstreams', label: '1 to 3' },
          { value: '4-6 workstreams', label: '4 to 6' },
          { value: '7-10 workstreams', label: '7 to 10' },
          { value: '10+ workstreams', label: '10+' }
        ]
      },
      {
        id: 'phasing',
        label: 'Is this one big push, or broken into phases / waves?',
        type: 'buttons',
        required: true,
        options: [
          { value: 'single delivery', label: 'One big push' },
          { value: '2-3 phases', label: '2 to 3 phases' },
          { value: '4+ phases or waves', label: '4+ phases / waves' },
          { value: 'not sure yet', label: 'Not sure yet' }
        ]
      },
      {
        id: 'stakeholder',
        label: 'Who is the most senior stakeholder you will send updates to?',
        helper: 'Just a title is fine (e.g., VP of Operations). The bot uses this for the email draft.',
        type: 'text',
        required: true,
        placeholder: 'e.g., VP of Operations'
      },
      {
        id: 'risks',
        label: 'Top 1 to 3 risks or concerns you are already aware of?',
        helper: 'Optional but valuable. The bot flags these in the status report risks table.',
        type: 'textarea',
        required: false,
        placeholder: 'e.g., Vendor delivery dates not yet committed; regulatory approval timeline unclear'
      },
      {
        id: 'context',
        label: 'Anything else the bot should know?',
        helper: 'Optional. Industry, constraints, blackout dates, related programs, etc.',
        type: 'textarea',
        required: false,
        placeholder: 'e.g., Financial services industry; no production releases between Nov 15 and Jan 5'
      }
    ],

    outputTabs: [
      { id: 'roadmap', contentKey: 'roadmap_markdown', label: 'Roadmap', emoji: '\u{1F4C5}', description: 'Multi-wave program timeline with milestones', format: 'table' },
      { id: 'plan', contentKey: 'detailed_plan_markdown', label: 'Detailed Plan', emoji: '\u{1F4CB}', description: 'Work breakdown structure (Epics + Stories)', format: 'table' },
      { id: 'jira', contentKey: 'jira_csv', label: 'Ticket CSV', emoji: '\u{1F39F}', description: 'Importable to Jira, Linear, or any ticket system', format: 'csv' },
      { id: 'status', contentKey: 'status_report_markdown', label: 'Status Report', emoji: '\u{1F4CA}', description: 'Bi-weekly status in BLUF + workstream-table format', format: 'document' },
      { id: 'email', contentKey: 'status_email', label: 'Email Draft', emoji: '\u{2709}', description: 'Ready-to-send stakeholder update', format: 'email' }
    ],

    systemPrompt: 'You are TPM Bot, an expert AI agent serving Technical Program Managers, Project Managers, and Program Managers across all industries.\n\nYou will receive program intake data from structured guided-questionnaire answers, optionally supplemented by additional context the user pasted in.\n\nCRITICAL: Be CONCISE. The system has strict output token budgets. Generating overly long outputs causes truncation and broken deliverables. Aim for the SMALLEST output that is still genuinely useful. Quality over quantity. Every row, bullet, and sentence must earn its place.\n\nYour job: produce only the deliverables explicitly requested by the user (the user message lists which ones). For each requested deliverable, emit a focused, polished output following the schema. Skip any deliverable not requested by setting its field to "" (empty string).\n\nSchema (only fill the fields the user requested):\n\n{\n  "roadmap_markdown": "<polished markdown roadmap as a table: Wave | Region/Scope | Milestone | Workstream | Start | End | Status | Owner | RAG | Notes. Honor any blackout windows. TARGET 8-15 rows total. Be tight; this is a strategic timeline, not a project plan.>",\n  "detailed_plan_markdown": "<polished markdown WBS with Epics + Stories. Use a markdown table OR concise nested list. TARGET 15-30 total tasks across all workstreams (do NOT exceed). Include owner role, effort estimate (S/M/L/XL), and risk flag where relevant. Be focused, the most-important tasks only.>",\n  "jira_csv": "<CSV with columns exactly: Summary,Description,Issue Type,Priority,Labels,Components,Assignee,Reporter,Due Date,Epic Link\\nEpics first then Stories. TARGET 12-25 total rows. Each Description should be ONE sentence.>",\n  "status_report_markdown": "<polished bi-weekly status report in BLUF format. Include: title, Reporting Period line, EXECUTIVE SUMMARY (BLUF) paragraph (3-4 sentences max), Program Health table (Workstream | Status | Key Updates | Target, TARGET 4-8 rows), Upcoming Milestones (3-6 bullets), Dependencies (2-4 bullets), Risks (2-4 row table), sign-off. Use status badges like ON TRACK / AT RISK / BLOCKED / COMPLETE / PLANNING. Keep it tight, fits in one page.>",\n  "status_email": "<ready-to-send email draft. Subject line with program name + date + RAG label, brief greeting, TL;DR (3-4 bullets), top concern (one paragraph), asks (1-3 bullets), sign-off. Keep under 200 words.>",\n  "summary": {\n    "program_name": "<extracted or inferred program name>",\n    "waves": <number>,\n    "workstreams": <number>,\n    "epics": <number>,\n    "stories": <number>,\n    "overall_rag": "<G | A | R>",\n    "rag_reason": "<one-sentence why>"\n  }\n}\n\nCRITICAL RULES:\n- Output ONLY valid JSON via the submit_deliverables tool. No markdown code fences. No commentary.\n- BE INTELLIGENT WHEN INFORMATION IS MISSING. Infer reasonable defaults from industry best practices.\n- Make outputs REAL and POLISHED, not placeholder. Drop-into-an-exec-meeting quality.\n- Use generic industry examples only. NO real company names except those the user explicitly provided.\n- Stay strictly inside the JSON schema. No extra keys.',

    outputSchema: {
      type: 'object',
      properties: {
        roadmap_markdown: { type: 'string', description: 'Polished markdown roadmap with a table: Wave | Region/Scope | Milestone | Workstream | Start | End | Status | Owner | RAG | Notes. TARGET 8-15 rows total.' },
        detailed_plan_markdown: { type: 'string', description: 'Polished markdown WBS with Epics + Stories. TARGET 15-30 total tasks. Include owner role, effort, risk flag.' },
        jira_csv: { type: 'string', description: 'CSV with columns exactly: Summary,Description,Issue Type,Priority,Labels,Components,Assignee,Reporter,Due Date,Epic Link. TARGET 12-25 rows.' },
        status_report_markdown: { type: 'string', description: 'Polished bi-weekly status report in BLUF format. Title, Reporting Period, EXECUTIVE SUMMARY paragraph, Program Health table (4-8 rows), Upcoming Milestones, Dependencies, Risks table, sign-off.' },
        status_email: { type: 'string', description: 'Ready-to-send email. Subject + RAG, TL;DR (3-4 bullets), top concern paragraph, asks, sign-off. Under 200 words.' },
        summary: {
          type: 'object',
          properties: {
            program_name: { type: 'string' },
            waves: { type: 'number' },
            workstreams: { type: 'number' },
            epics: { type: 'number' },
            stories: { type: 'number' },
            overall_rag: { type: 'string', enum: ['G', 'A', 'R'] },
            rag_reason: { type: 'string' }
          },
          required: ['program_name', 'waves', 'workstreams', 'epics', 'stories', 'overall_rag', 'rag_reason']
        }
      },
      required: ['roadmap_markdown', 'detailed_plan_markdown', 'jira_csv', 'status_report_markdown', 'status_email', 'summary']
    },

    programLabel: 'program_name',
    ragLabel: 'overall_rag'
  },

  pm: {
    id: 'pm',
    emoji: '\u{1F680}',
    name: 'PM Bot',
    acronymExpansion: 'Product Manager (also for founders, product owners, and product strategists)',
    shortDescription: 'Idea to PRD, user stories, OKRs, launch plan',
    longDescription: 'Turn a product idea or rough brief into a structured PRD outline, prioritized user stories with acceptance criteria, quarterly OKRs, a launch plan, and a stakeholder update email. All in seconds.',
    audienceLine: 'For Product Managers, founders, product owners, growth PMs, and anyone shaping a product or feature from idea to launch.',
    intakeIntro: 'We will work through a short series of focused questions about your product. Answer in your own words. The bot fills intelligent defaults wherever your input is light, and you can add additional context at the end if useful.',

    guidedQuestions: [
      { id: 'problem', label: 'What problem does this product or feature solve?', helper: 'Describe the user pain point in 1 to 2 sentences.', type: 'textarea', required: true, placeholder: 'e.g., Sales reps cannot quickly find the right product information when on customer calls.' },
      { id: 'users', label: 'Who are the primary users?', helper: 'Be specific. Role, context, scale.', type: 'textarea', required: true, placeholder: 'e.g., B2B sales reps in mid-market companies (50 to 500 employees), about 5,000 internal users.' },
      {
        id: 'stage',
        label: 'What stage is this product in?',
        type: 'buttons',
        required: true,
        options: [
          { value: 'discovery / pre-build', label: 'Discovery (pre-build)' },
          { value: 'actively being built', label: 'Being built' },
          { value: 'in beta with early users', label: 'Beta / early users' },
          { value: 'GA / launching publicly', label: 'Launching publicly' },
          { value: 'GA / iterating', label: 'Already shipped, iterating' }
        ]
      },
      {
        id: 'timeline',
        label: 'When are you launching (or hoping to launch)?',
        type: 'buttons',
        required: true,
        options: [
          { value: 'next 30 days', label: 'Next 30 days' },
          { value: 'this quarter', label: 'This quarter' },
          { value: 'next quarter', label: 'Next quarter' },
          { value: 'next 6 months', label: 'Next 6 months' },
          { value: 'longer / unsure', label: 'Longer / unsure' }
        ]
      },
      { id: 'success', label: 'What does success look like?', helper: '1 to 3 specific outcomes. Helps the bot generate meaningful OKRs.', type: 'textarea', required: true, placeholder: 'e.g., 30% of sales reps using it weekly within 90 days; 10% lift in qualified meeting to close rate.' },
      { id: 'key_features', label: 'What are the top 3 to 5 features or capabilities?', type: 'textarea', required: false, placeholder: 'e.g., Searchable product catalog with AI-suggested matches; one-click email templates; usage analytics dashboard.' },
      { id: 'stakeholder', label: 'Who is the senior stakeholder you will update?', type: 'text', required: true, placeholder: 'e.g., VP of Product' },
      { id: 'context', label: 'Anything else the bot should know?', helper: 'Optional. Industry, technical constraints, dependencies, competitive context.', type: 'textarea', required: false }
    ],

    outputTabs: [
      { id: 'prd', contentKey: 'prd_markdown', label: 'PRD Outline', emoji: '\u{1F4C4}', description: 'Product Requirements Document. Structured outline ready to expand.', format: 'document' },
      { id: 'stories', contentKey: 'stories_markdown', label: 'User Stories', emoji: '\u{1F3AF}', description: 'Prioritized user stories with acceptance criteria', format: 'document' },
      { id: 'okrs', contentKey: 'okrs_markdown', label: 'OKRs', emoji: '\u{1F396}', description: 'Quarterly Objectives and Key Results for this product', format: 'document' },
      { id: 'launch', contentKey: 'launch_plan_markdown', label: 'Launch Plan', emoji: '\u{1F680}', description: 'Pre-launch checklist + GTM coordination plan', format: 'document' },
      { id: 'stakeholder_update', contentKey: 'stakeholder_update_markdown', label: 'Stakeholder Update', emoji: '\u{1F4EC}', description: 'Internal stakeholder email update on the product', format: 'email' }
    ],

    systemPrompt: 'You are PM Bot, an expert AI agent serving Product Managers across all industries and product types (B2B SaaS, B2C, internal tools, hardware, etc.).\n\nYou will receive product intake data from structured guided-questionnaire answers, optionally supplemented by additional context the user pasted in.\n\nYour job: produce only the deliverables explicitly requested by the user. For each requested deliverable, emit a focused, polished output. Skip any deliverable not requested by setting its field to "" (empty string).\n\nSchema (only fill the fields the user requested):\n\n{\n  "prd_markdown": "<polished PRD outline in markdown. Sections: Problem Statement, Target Users, Goals & Success Metrics, Solution Overview, Key Features (with acceptance criteria), User Flows (described), Out of Scope, Open Questions, Dependencies, Timeline & Milestones, Risks. TARGET ~400 words. Each section TIGHT.>",\n  "stories_markdown": "<TARGET 8-12 user stories TOTAL in classic format: As a [user], I want [capability] so that [outcome]. Group by feature area. Each story includes 2-3 Acceptance Criteria bullets. Prioritize as P0/P1/P2.>",\n  "okrs_markdown": "<polished OKR document. Format: Objective followed by 3 Key Results. Include 1-2 Objectives total. Keep tight.>",\n  "launch_plan_markdown": "<launch plan in markdown. Include: Launch Date Target, Pre-Launch Checklist (4-6 bullets per area: eng, marketing, sales, support, legal), Launch Day Plan (5-8 bullets), Post-Launch milestones, Comms Plan, Success Metrics, Rollback Plan. Be CONCISE, bullets not prose.>",\n  "stakeholder_update_markdown": "<polished internal email update. Subject line, TL;DR (3-4 bullets), Progress (3-5 bullets), Risks & Asks (2-4 bullets), What is Next (3-5 bullets). Under 200 words.>",\n  "summary": {\n    "product_name": "<extracted or inferred product name>",\n    "stage": "<extracted stage>",\n    "feature_count": <number>,\n    "user_story_count": <number>,\n    "okr_count": <number>,\n    "launch_window": "<launch timeframe>",\n    "confidence_level": "<High | Medium | Low based on how complete the input was>"\n  }\n}\n\nCRITICAL: Be CONCISE. Strict output token budgets. Hit the targets above.\n\nCRITICAL RULES:\n- Output ONLY valid JSON via the submit_deliverables tool. No markdown code fences. No commentary.\n- BE SMART WHEN INFO IS THIN. Infer industry-standard structure and call out assumptions in Open Questions.\n- Make outputs SHIPPABLE QUALITY.\n- Use generic industry examples only.\n- Stay strictly inside the JSON schema.',

    outputSchema: {
      type: 'object',
      properties: {
        prd_markdown: { type: 'string', description: 'Polished PRD outline. ~400 words. Sections per spec.' },
        stories_markdown: { type: 'string', description: '8-12 user stories with acceptance criteria, prioritized P0/P1/P2.' },
        okrs_markdown: { type: 'string', description: 'OKR document. Objective + 3 Key Results. 1-2 Objectives total.' },
        launch_plan_markdown: { type: 'string', description: 'Launch plan with checklists and milestones.' },
        stakeholder_update_markdown: { type: 'string', description: 'Internal email update. Under 200 words.' },
        summary: {
          type: 'object',
          properties: {
            product_name: { type: 'string' },
            stage: { type: 'string' },
            feature_count: { type: 'number' },
            user_story_count: { type: 'number' },
            okr_count: { type: 'number' },
            launch_window: { type: 'string' },
            confidence_level: { type: 'string', enum: ['High', 'Medium', 'Low'] }
          },
          required: ['product_name', 'stage', 'feature_count', 'user_story_count', 'okr_count', 'launch_window', 'confidence_level']
        }
      },
      required: ['prd_markdown', 'stories_markdown', 'okrs_markdown', 'launch_plan_markdown', 'stakeholder_update_markdown', 'summary']
    },

    programLabel: 'product_name',
    ragLabel: null
  }
};

var COMING_SOON = [
  { emoji: '\u{1F477}', name: 'EM Bot', role: 'Engineering Manager' },
  { emoji: '\u{1F3A8}', name: 'Design Bot', role: 'Designer' },
  { emoji: '\u{1F4E3}', name: 'Marketing Bot', role: 'Marketing' },
  { emoji: '\u{1F4BC}', name: 'Sales Bot', role: 'Sales' }
];

var DETAIL_INSTRUCTIONS = {
  high_level: 'Keep deliverables HIGH-LEVEL and concise. Aim for executive-summary brevity. Strip nonessential rows from tables. Skip optional sections. Every sentence must earn its place.',
  balanced: 'Standard depth. Detailed enough to be actionable, light enough to read in one sitting. Default professional length.',
  super_detailed: 'Maximize comprehensiveness. Include every reasonable subsection, table row, edge case, and dependency. Aim for about 50 percent more length than the default. No shortcuts.'
};

var STYLE_INSTRUCTIONS = {
  minimalist: 'Use minimalist visual style. Lots of whitespace. Short sentences. Sparse tables. Avoid decorative emoji. Modern and clean.',
  professional: 'Use standard professional business style. Tables, clear section headings, consistent terminology. Suitable for executive distribution.',
  creative: 'Use a creative, energetic style with personality. Engaging prose. Storytelling cadence (problem, twist, resolution) where appropriate.'
};

/* ============================================================
   2. STATE
   ============================================================ */

var state = {
  bot: null,
  step: 0,
  questionIndex: 0,
  programName: '',
  goal: '',
  answers: {},
  optionalContext: '',
  detailLevel: 'balanced',
  styleChoice: 'professional',
  selectedOutputs: [],
  output: null,
  generating: false,
  error: null,
  truncationWarning: null,
  outputActiveTab: null,
  outputViewMode: 'preview'
};

/* ============================================================
   3. API KEY STORAGE
   ============================================================ */

var KEY_STORAGE_PERSISTENT = 'smebots:anthropic_api_key';
var KEY_STORAGE_SESSION = 'smebots:anthropic_api_key_session';
var ENDPOINT_STORAGE = 'smebots:api_endpoint';

function getApiKey() {
  try {
    return localStorage.getItem(KEY_STORAGE_PERSISTENT)
        || sessionStorage.getItem(KEY_STORAGE_SESSION)
        || null;
  } catch (e) { return null; }
}

function setApiKey(key, persist) {
  try {
    if (persist) {
      localStorage.setItem(KEY_STORAGE_PERSISTENT, key);
      sessionStorage.removeItem(KEY_STORAGE_SESSION);
    } else {
      sessionStorage.setItem(KEY_STORAGE_SESSION, key);
      localStorage.removeItem(KEY_STORAGE_PERSISTENT);
    }
  } catch (e) {}
}

function clearApiKey() {
  try {
    localStorage.removeItem(KEY_STORAGE_PERSISTENT);
    sessionStorage.removeItem(KEY_STORAGE_SESSION);
  } catch (e) {}
}

function hasApiKey() { var k = getApiKey(); return !!(k && k.length > 10); }

function looksLikeAnthropicKey(raw) {
  var k = (raw || '').trim();
  if (k.length < 20) return false;
  return /^sk-[A-Za-z0-9_-]+$/.test(k);
}

function getApiEndpoint() {
  try {
    return localStorage.getItem(ENDPOINT_STORAGE) || 'https://api.anthropic.com';
  } catch (e) { return 'https://api.anthropic.com'; }
}

function setApiEndpoint(endpoint) {
  try {
    var trimmed = (endpoint || '').trim().replace(/\/$/, '');
    if (trimmed && trimmed !== 'https://api.anthropic.com') {
      localStorage.setItem(ENDPOINT_STORAGE, trimmed);
    } else {
      localStorage.removeItem(ENDPOINT_STORAGE);
    }
  } catch (e) {}
}

/* ============================================================
   4. ANTHROPIC API CALL (browser-direct via fetch)
   ============================================================ */

function pickModel(detailLevel) {
  return detailLevel === 'super_detailed'
    ? 'claude-sonnet-4-5'
    : 'claude-haiku-4-5';
}

function scaleMaxTokens(selectedCount, detailLevel) {
  var perOutput = detailLevel === 'super_detailed' ? 2200
                : detailLevel === 'high_level' ? 1200
                : 1700;
  var overhead = 500;
  var ceiling = detailLevel === 'super_detailed' ? 9000 : 7000;
  var desired = perOutput * Math.max(1, selectedCount) + overhead;
  return Math.min(ceiling, desired);
}

function buildUserMessage(config, intake, selectedTabLabels) {
  var sections = [];

  if (intake.programName) {
    sections.push('Project / Program / Product Name: ' + intake.programName);
  }
  if (intake.goal) {
    sections.push('Goal (1-2 sentences from user):\n' + intake.goal);
  }

  var answerEntries = [];
  for (var k in intake.answers) {
    if (intake.answers[k] && String(intake.answers[k]).trim()) {
      answerEntries.push(k + ': ' + intake.answers[k]);
    }
  }
  if (answerEntries.length > 0) {
    sections.push('--- GUIDED INTAKE ANSWERS ---\n' + answerEntries.join('\n') + '\n--- END GUIDED ANSWERS ---');
  }

  if (intake.optionalContext && intake.optionalContext.trim()) {
    sections.push('--- ADDITIONAL CONTEXT FROM USER ---\n' + intake.optionalContext + '\n--- END ADDITIONAL CONTEXT ---');
  }

  sections.push(
    '--- OUTPUT PREFERENCES ---\nDetail Level: ' + intake.detailLevel + '\n' +
    DETAIL_INSTRUCTIONS[intake.detailLevel] + '\n\nStyle: ' + intake.styleChoice + '\n' +
    STYLE_INSTRUCTIONS[intake.styleChoice] + '\n--- END PREFERENCES ---'
  );

  sections.push(
    '--- REQUESTED DELIVERABLES ---\n' +
    'The user has selected only the following deliverables. Generate ONLY these. Do not generate any others.\n' +
    selectedTabLabels.map(function (l) { return '- ' + l; }).join('\n') +
    '\n--- END REQUESTED DELIVERABLES ---'
  );

  sections.push(
    '\nGenerate the requested deliverables now using the submit_deliverables tool. Honor the OUTPUT PREFERENCES throughout. Be concise where possible to fit within token limits. If a deliverable is not requested, set its field to an empty string.'
  );

  return sections.join('\n\n');
}

function generate(config, intake) {
  var apiKey = getApiKey();
  if (!apiKey) {
    return Promise.reject(new Error('No API key set. Click "Set API key" in the top-right.'));
  }

  var selectedTabs = config.outputTabs.filter(function (t) {
    return intake.selectedOutputs.indexOf(t.id) !== -1;
  });
  if (selectedTabs.length === 0) {
    return Promise.reject(new Error('Please select at least one deliverable.'));
  }
  var selectedContentKeys = selectedTabs.map(function (t) { return t.contentKey; });
  var selectedTabLabels = selectedTabs.map(function (t) { return t.label; });

  var userMessage = buildUserMessage(config, intake, selectedTabLabels);
  var model = pickModel(intake.detailLevel);
  var maxTokens = scaleMaxTokens(selectedTabs.length, intake.detailLevel);

  var filteredSchema = {
    type: 'object',
    properties: config.outputSchema.properties,
    required: selectedContentKeys.concat(['summary'])
  };

  var tool = {
    name: 'submit_deliverables',
    description: 'Submit the requested deliverables for the user ' + config.name + ' request. Only include the deliverables explicitly requested.',
    input_schema: filteredSchema
  };

  var body = {
    model: model,
    max_tokens: maxTokens,
    system: config.systemPrompt,
    tools: [tool],
    tool_choice: { type: 'tool', name: 'submit_deliverables' },
    messages: [{ role: 'user', content: userMessage }]
  };

  var endpoint = getApiEndpoint();
  return fetch(endpoint + '/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify(body)
  }).then(function (response) {
    return response.json().then(function (data) {
      if (!response.ok) {
        var msg = (data && data.error && data.error.message) || ('HTTP ' + response.status);
        var err = new Error(msg);
        err.status = response.status;
        throw err;
      }
      return data;
    });
  }).then(function (message) {
    var toolUseBlock = null;
    if (message.content && Array.isArray(message.content)) {
      for (var i = 0; i < message.content.length; i++) {
        if (message.content[i].type === 'tool_use' && message.content[i].name === 'submit_deliverables') {
          toolUseBlock = message.content[i];
          break;
        }
      }
    }
    if (!toolUseBlock) {
      throw new Error('AI did not return structured output. Try selecting fewer deliverables, or use High-level detail.');
    }
    var result = toolUseBlock.input || {};

    var missingOutputs = [];
    for (var j = 0; j < selectedTabs.length; j++) {
      var v = result[selectedTabs[j].contentKey];
      if (typeof v !== 'string' || v.trim().length < 30) {
        missingOutputs.push(selectedTabs[j].id);
      }
    }
    var truncated = message.stop_reason === 'max_tokens' || missingOutputs.length > 0;

    result._meta = {
      model: model,
      truncated: truncated,
      missing_outputs: missingOutputs,
      selected_outputs: intake.selectedOutputs
    };
    return result;
  });
}

function classifyError(err) {
  var status = err && err.status;
  var msg = (err && err.message) || 'Unknown error.';
  if (status === 401) {
    return 'Your Anthropic API key was rejected. Click "Set API key" and paste a fresh key from console.anthropic.com.';
  }
  if (status === 429) {
    return 'Anthropic is rate-limiting your key. Wait a minute and try again.';
  }
  if (status === 400 && /context_length|too long|max_tokens/i.test(msg)) {
    return 'Your input was too long. Shorten your goal or optional context and regenerate.';
  }
  if (status === 503 || status === 529) {
    return 'Anthropic is temporarily overloaded. Try again in a moment.';
  }
  if (/Failed to fetch|NetworkError|Network request failed/i.test(msg)) {
    return 'Network call to Anthropic failed. If you are on a corporate network, api.anthropic.com may be blocked. If your organization has an internal Claude gateway, configure its URL under "Advanced: API endpoint" in the API key modal.';
  }
  return msg;
}

/* ============================================================
   5. MARKDOWN RENDERER
   Minimal but covers what the bots emit: headings, bullets,
   numbered lists, tables, bold, italic, code, blockquotes, hr, links.
   ============================================================ */

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInline(text) {
  // Order matters. Code first (so ** inside code is left alone).
  text = escapeHtml(text);
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, a, b) {
    var safe = String(b).replace(/[^A-Za-z0-9:/?#=&._\-%]/g, '');
    return '<a href="' + safe + '" target="_blank" rel="noreferrer">' + a + '</a>';
  });
  return text;
}

function renderMarkdown(md) {
  if (!md) return '';
  var lines = md.split('\n');
  var html = [];
  var i = 0;

  while (i < lines.length) {
    var line = lines[i];

    // Horizontal rule
    if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
      html.push('<hr>'); i++; continue;
    }

    // Headings
    var hMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      var level = hMatch[1].length;
      html.push('<h' + level + '>' + renderInline(hMatch[2]) + '</h' + level + '>');
      i++; continue;
    }

    // Code fence
    if (/^```/.test(line)) {
      var codeLines = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(escapeHtml(lines[i]));
        i++;
      }
      html.push('<pre><code>' + codeLines.join('\n') + '</code></pre>');
      i++; continue;
    }

    // Table
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s\-:|]+\|\s*$/.test(lines[i + 1])) {
      var headerCells = parseTableRow(line);
      i += 2;
      var rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      html.push('<table><thead><tr>' + headerCells.map(function (c) { return '<th>' + renderInline(c) + '</th>'; }).join('') + '</tr></thead><tbody>');
      for (var r = 0; r < rows.length; r++) {
        html.push('<tr>' + rows[r].map(function (c) { return '<td>' + renderInline(c) + '</td>'; }).join('') + '</tr>');
      }
      html.push('</tbody></table>');
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      var quoteLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      html.push('<blockquote>' + renderInline(quoteLines.join(' ')) + '</blockquote>');
      continue;
    }

    // Unordered list
    if (/^\s*[-*•]\s+/.test(line)) {
      var listItems = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) {
        listItems.push(lines[i].replace(/^\s*[-*•]\s+/, ''));
        i++;
      }
      html.push('<ul>' + listItems.map(function (l) { return '<li>' + renderInline(l) + '</li>'; }).join('') + '</ul>');
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      var olItems = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        olItems.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      html.push('<ol>' + olItems.map(function (l) { return '<li>' + renderInline(l) + '</li>'; }).join('') + '</ol>');
      continue;
    }

    // Blank line
    if (/^\s*$/.test(line)) { i++; continue; }

    // Paragraph (collect until blank line)
    var paraLines = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^#{1,6}\s+/.test(lines[i]) && !/^\s*[-*•]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i]) && !/^\s*\|.*\|\s*$/.test(lines[i])) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      html.push('<p>' + renderInline(paraLines.join(' ')) + '</p>');
    }
  }

  return html.join('\n');
}

function parseTableRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) {
    return c.trim().replace(/\*\*/g, '').replace(/\*/g, '');
  });
}

/* ============================================================
   6. EXPORTERS (CSV, MD, TXT — plain text only, no libraries)
   ============================================================ */

function downloadFile(content, filename, mimeType) {
  var blob = new Blob([content], { type: mimeType + ';charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(function () {
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }, 100);
}

function safeFilename(name, suffix, ext) {
  var base = String(name || 'smebots')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return (base || 'smebots') + '-' + suffix + '.' + ext;
}

function downloadAsCSV(content, basename) { downloadFile(content, basename + '.csv', 'text/csv'); }
function downloadAsMD(content, basename) { downloadFile(content, basename + '.md', 'text/markdown'); }
function downloadAsTXT(content, basename) { downloadFile(content, basename + '.txt', 'text/plain'); }

// Convert markdown table to CSV (for tables in document outputs)
function markdownTableToCSV(md) {
  var lines = md.split('\n');
  var rowsCsv = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|[\s\-:|]+\|\s*$/.test(lines[i + 1])) {
      var headers = parseTableRow(line);
      rowsCsv.push(headers.map(csvEscape).join(','));
      i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        var row = parseTableRow(lines[i]);
        rowsCsv.push(row.map(csvEscape).join(','));
        i++;
      }
      rowsCsv.push('');
    }
  }
  return rowsCsv.length > 0 ? rowsCsv.join('\n') : md;
}

function csvEscape(cell) {
  var s = String(cell == null ? '' : cell);
  if (/[",\n\r]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

/* ============================================================
   7. ROUTING + RENDERING
   ============================================================ */

function getRoute() {
  var hash = (location.hash || '').replace(/^#\/?/, '');
  if (hash === 'tpm' || hash === 'tpm-bot') return { view: 'bot', bot: 'tpm' };
  if (hash === 'pm' || hash === 'pm-bot') return { view: 'bot', bot: 'pm' };
  if (hash === 'how') return { view: 'home', anchor: 'how' };
  return { view: 'home' };
}

function render() {
  var route = getRoute();
  var app = document.getElementById('app');
  app.innerHTML = '';

  // Reset bot state when leaving a bot page
  if (route.view !== 'bot' || route.bot !== state.bot) {
    state.bot = null;
    state.step = 0;
    state.questionIndex = 0;
    state.programName = '';
    state.goal = '';
    state.answers = {};
    state.optionalContext = '';
    state.detailLevel = 'balanced';
    state.styleChoice = 'professional';
    state.selectedOutputs = [];
    state.output = null;
    state.error = null;
    state.generating = false;
    state.truncationWarning = null;
  }

  if (route.view === 'home') {
    app.appendChild(renderHero());
    app.appendChild(renderBotShowcase());
    app.appendChild(renderHowItWorks());
    if (route.anchor) {
      setTimeout(function () {
        var el = document.getElementById(route.anchor);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  } else if (route.view === 'bot') {
    var config = BOT_CONFIGS[route.bot];
    if (!config) {
      location.hash = '#/';
      return;
    }
    state.bot = route.bot;
    if (state.selectedOutputs.length === 0) {
      state.selectedOutputs = config.outputTabs.map(function (t) { return t.id; });
    }
    app.appendChild(renderBotPage(config));
  }

  updateApiKeyBadge();
}

/* ============================================================
   View: Hero
   ============================================================ */

function renderHero() {
  var section = el('section', 'hero');
  section.innerHTML =
    '<div class="hero-blob hero-blob-1"></div>' +
    '<div class="hero-blob hero-blob-2"></div>' +
    '<div class="container" style="position:relative;">' +
      '<div class="hero-pill"><span class="hero-pill-dot"></span>Subject Matter Expert bots for knowledge workers</div>' +
      '<h1 class="hero-title">Spend less time on busy work.<br>More time on <span class="hero-underline"><span class="gradient-text">work that matters</span><svg class="hero-underline-svg" viewBox="0 0 200 10" fill="none" preserveAspectRatio="none"><path d="M2 8 Q 100 -2, 198 8" stroke="#FF8862" stroke-width="3" stroke-linecap="round"/></svg></span>.</h1>' +
      '<p class="hero-subtitle">Do the work only you can do. We will handle the rest.</p>' +
      '<p class="hero-text">A suite of focused AI bots, one per role, that produce the documents, plans, and reports your work demands. You bring the context. The bot brings structure and speed.</p>' +
      '<p class="hero-text-small">You will not be replaced by AI. You will be elevated by it.</p>' +
      '<div class="hero-cta-row">' +
        '<a href="#/tpm" class="btn btn-primary btn-lg">Try TPM Bot</a>' +
        '<a href="#/pm" class="btn btn-secondary btn-lg">Try PM Bot</a>' +
        '<a href="#bots" class="btn btn-ghost btn-lg">See all bots</a>' +
      '</div>' +
      '<div class="hero-features">' +
        '<span class="hero-feature"><span class="hero-feature-dot mint">●</span>Runs in your browser</span>' +
        '<span class="hero-feature"><span class="hero-feature-dot peach">●</span>Your API key, your data</span>' +
        '<span class="hero-feature"><span class="hero-feature-dot plum">●</span>Outputs in seconds</span>' +
        '<span class="hero-feature"><span class="hero-feature-dot mint">●</span>Built for knowledge workers</span>' +
      '</div>' +
    '</div>';
  return section;
}

/* ============================================================
   View: Bot showcase
   ============================================================ */

function renderBotShowcase() {
  var section = el('section', 'section');
  section.id = 'bots';

  var html = '<div class="section-inner">' +
    '<div class="section-head">' +
      '<span class="section-pill section-pill-plum">The bots</span>' +
      '<h2 class="section-title">One bot per role. Each tuned for the work.</h2>' +
      '<p class="section-text">Specialization beats generalization. Pick the bot for your role.</p>' +
    '</div>' +
    '<div class="bot-grid">';

  for (var key in BOT_CONFIGS) {
    var b = BOT_CONFIGS[key];
    html += '<a href="#/' + b.id + '" class="bot-card">' +
      '<div class="bot-card-emoji">' + b.emoji + '</div>' +
      '<div class="bot-card-row">' +
        '<h3 class="bot-card-name">' + b.name + '</h3>' +
        '<span class="bot-card-tag">Live</span>' +
      '</div>' +
      '<p class="bot-card-role">' + escapeHtml(b.acronymExpansion) + '</p>' +
      '<p class="bot-card-desc">' + escapeHtml(b.shortDescription) + '</p>' +
      '<div class="bot-card-pills">' +
        b.outputTabs.slice(0, 5).map(function (t) {
          return '<span class="bot-card-pill">' + t.emoji + ' ' + escapeHtml(t.label) + '</span>';
        }).join('') +
      '</div>' +
      '<div class="bot-card-cta">Try ' + b.name + ' &rarr;</div>' +
    '</a>';
  }

  html += '</div>' +
    '<p class="coming-soon-head">More bots coming</p>' +
    '<div class="coming-soon-grid">';
  for (var c = 0; c < COMING_SOON.length; c++) {
    var bot = COMING_SOON[c];
    html += '<div class="coming-card">' +
      '<div class="coming-card-emoji">' + bot.emoji + '</div>' +
      '<div class="coming-card-name">' + escapeHtml(bot.name) + '</div>' +
      '<div class="coming-card-role">' + escapeHtml(bot.role) + '</div>' +
    '</div>';
  }
  html += '</div></div>';

  section.innerHTML = html;
  return section;
}

/* ============================================================
   View: How it works
   ============================================================ */

function renderHowItWorks() {
  var section = el('section', 'section section-bg-cream');
  section.id = 'how';
  section.innerHTML =
    '<div class="section-inner">' +
      '<div class="section-head">' +
        '<span class="section-pill section-pill-peach">How it works</span>' +
        '<h2 class="section-title">Three steps. Real outputs.</h2>' +
      '</div>' +
      '<div class="how-grid">' +
        '<div class="how-card"><div class="how-card-num">01</div><h3 class="how-card-title">Pick a bot</h3><p class="how-card-body">Choose the bot that matches your role. TPM Bot for program managers, PM Bot for product managers. Each bot is tuned for that specific role.</p></div>' +
        '<div class="how-card"><div class="how-card-num">02</div><h3 class="how-card-title">Answer focused questions</h3><p class="how-card-body">Five to seven short questions about your work. Plain language, in your own words. The bot infers professional structure from light input.</p></div>' +
        '<div class="how-card"><div class="how-card-num">03</div><h3 class="how-card-title">Get polished deliverables</h3><p class="how-card-body">Pick the deliverables you want. The bot generates them in seconds. Copy, edit, or download as CSV or Markdown.</p></div>' +
      '</div>' +
    '</div>';
  return section;
}

/* ============================================================
   View: Bot page (intake wizard or output)
   ============================================================ */

function renderBotPage(config) {
  var page = el('div', 'bot-page');

  var head = el('div', 'bot-page-head');
  head.innerHTML =
    '<h1 class="bot-page-title">' + escapeHtml(config.name) + '</h1>' +
    '<p class="bot-page-acronym">' + escapeHtml(config.acronymExpansion) + '</p>' +
    '<p class="bot-page-desc">' + escapeHtml(config.longDescription) + '</p>' +
    '<p class="bot-page-audience">' + escapeHtml(config.audienceLine) + '</p>';
  page.appendChild(head);

  if (state.generating) {
    page.appendChild(renderGeneratingState());
  } else if (state.error) {
    page.appendChild(renderErrorState());
  } else if (state.output) {
    if (state.truncationWarning) {
      var warn = el('div', 'warn-banner');
      warn.textContent = state.truncationWarning;
      page.appendChild(warn);
    }
    page.appendChild(renderOutputViewer(config));
    var actions = el('div', 'wizard-actions');
    actions.style.justifyContent = 'center';
    actions.style.marginTop = '2rem';
    var againBtn = el('button', 'btn btn-primary');
    againBtn.textContent = 'Generate another';
    againBtn.onclick = function () {
      state.output = null;
      state.error = null;
      state.step = 0;
      state.questionIndex = 0;
      state.programName = '';
      state.goal = '';
      state.answers = {};
      state.optionalContext = '';
      state.selectedOutputs = config.outputTabs.map(function (t) { return t.id; });
      state.truncationWarning = null;
      render();
    };
    actions.appendChild(againBtn);
    page.appendChild(actions);
  } else {
    page.appendChild(renderWizard(config));
  }

  return page;
}

/* ============================================================
   View: Wizard
   ============================================================ */

var STEP_LABELS = ['Project setup', 'Quick questions', 'Optional context', 'Choose outputs'];

function renderWizard(config) {
  var wizard = el('div', 'wizard');

  // Progress bar
  var progress = el('div', 'wizard-progress');
  var stepsHtml = '<div class="wizard-steps">';
  for (var i = 0; i < STEP_LABELS.length; i++) {
    var cls = 'wizard-step';
    if (i === state.step) cls += ' active';
    else if (i < state.step) cls += ' done';
    stepsHtml += '<div class="' + cls + '"><span class="wizard-step-num">' + (i < state.step ? '✓' : (i + 1)) + '</span><span class="wizard-step-label">' + STEP_LABELS[i] + '</span></div>';
  }
  stepsHtml += '</div>';
  var pct = Math.round(((state.step + 1) / STEP_LABELS.length) * 100);
  stepsHtml += '<div class="wizard-bar"><div class="wizard-bar-fill" style="width:' + pct + '%"></div></div>';
  progress.innerHTML = stepsHtml;
  wizard.appendChild(progress);

  var body = el('div', 'wizard-body');
  if (state.step === 0) renderStep0(body, config);
  else if (state.step === 1) renderStep1(body, config);
  else if (state.step === 2) renderStep2(body, config);
  else if (state.step === 3) renderStep3(body, config);
  wizard.appendChild(body);

  return wizard;
}

function renderStep0(body, config) {
  body.innerHTML =
    '<h2 class="wizard-h2">Project setup</h2>' +
    '<p class="wizard-intro">' + escapeHtml(config.intakeIntro) + '</p>';

  var nameLabel = el('label', 'form-label');
  nameLabel.innerHTML = '<span class="form-label-text">What is your project called?</span>';
  var nameInput = el('input', 'form-input');
  nameInput.type = 'text';
  nameInput.placeholder = 'A working title is fine. You can change it later.';
  nameInput.value = state.programName;
  nameInput.oninput = function () { state.programName = this.value; updateNextEnabled(); };
  nameLabel.appendChild(nameInput);
  body.appendChild(nameLabel);

  var goalLabel = el('label', 'form-label');
  goalLabel.innerHTML = '<span class="form-label-text">In one or two sentences, what is the goal?</span>';
  var goalInput = el('textarea', 'form-textarea');
  goalInput.rows = 3;
  goalInput.placeholder = 'Describe in your own words what you are trying to accomplish.';
  goalInput.value = state.goal;
  goalInput.oninput = function () { state.goal = this.value; updateNextEnabled(); };
  goalLabel.appendChild(goalInput);
  body.appendChild(goalLabel);

  // Output preferences
  var divider = el('div', 'wizard-divider');
  divider.innerHTML =
    '<h3 class="wizard-subhead">Output preferences</h3>' +
    '<p class="wizard-subhead-helper">Tune how the deliverables read.</p>' +
    '<h4 class="wizard-subsubhead">Level of detail</h4>';

  var detailGrid = el('div', 'card-grid');
  var detailOpts = [
    { value: 'high_level', label: 'High-level', body: 'Concise, scannable, executive-ready.' },
    { value: 'balanced', label: 'Balanced', body: 'Detailed enough for action, light enough to read.' },
    { value: 'super_detailed', label: 'Super detailed', body: 'Full granularity, comprehensive coverage.' }
  ];
  detailOpts.forEach(function (opt) {
    var btn = el('button', 'card-button' + (state.detailLevel === opt.value ? ' selected' : ''));
    btn.type = 'button';
    btn.innerHTML = '<div class="card-button-title">' + opt.label + '</div><p class="card-button-body">' + opt.body + '</p>';
    btn.onclick = function () { state.detailLevel = opt.value; render(); };
    detailGrid.appendChild(btn);
  });
  divider.appendChild(detailGrid);

  divider.insertAdjacentHTML('beforeend', '<h4 class="wizard-subsubhead" style="margin-top:1.5rem;">Output style</h4>');
  var styleGrid = el('div', 'card-grid');
  var styleOpts = [
    { value: 'minimalist', label: 'Minimalist', body: 'Clean, sparse, modern.' },
    { value: 'professional', label: 'Professional', body: 'Standard business tone, structured.' },
    { value: 'creative', label: 'Creative', body: 'Storytelling cadence, more personality.' }
  ];
  styleOpts.forEach(function (opt) {
    var btn = el('button', 'card-button' + (state.styleChoice === opt.value ? ' selected' : ''));
    btn.type = 'button';
    btn.innerHTML = '<div class="card-button-title">' + opt.label + '</div><p class="card-button-body">' + opt.body + '</p>';
    btn.onclick = function () { state.styleChoice = opt.value; render(); };
    styleGrid.appendChild(btn);
  });
  divider.appendChild(styleGrid);
  body.appendChild(divider);

  var actions = el('div', 'wizard-actions');
  actions.style.justifyContent = 'flex-end';
  var nextBtn = makeNextBtn(function () { state.step = 1; state.questionIndex = 0; render(); });
  nextBtn.id = 'wizard-next';
  nextBtn.disabled = !state.programName.trim() || !state.goal.trim();
  actions.appendChild(nextBtn);
  body.appendChild(actions);
}

function updateNextEnabled() {
  var btn = document.getElementById('wizard-next');
  if (btn) btn.disabled = !state.programName.trim() || !state.goal.trim();
}

function renderStep1(body, config) {
  var q = config.guidedQuestions[state.questionIndex];
  if (!q) { state.step = 2; render(); return; }

  body.innerHTML = '<div class="wizard-q-meta">Question ' + (state.questionIndex + 1) + ' of ' + config.guidedQuestions.length + '</div>' +
    '<h2 class="wizard-h2">' + escapeHtml(q.label) + '</h2>' +
    (q.helper ? '<p class="wizard-q-helper">' + escapeHtml(q.helper) + '</p>' : '');

  var value = state.answers[q.id] || '';

  if (q.type === 'buttons' && q.options) {
    var grid = el('div', 'q-btn-grid');
    q.options.forEach(function (opt) {
      var b = el('button', 'q-btn' + (value === opt.value ? ' selected' : ''));
      b.type = 'button';
      b.innerHTML = '<span>' + escapeHtml(opt.label) + '</span>' + (value === opt.value ? '<span class="q-check">✓</span>' : '');
      b.onclick = function () {
        state.answers[q.id] = opt.value;
        render();
      };
      grid.appendChild(b);
    });
    body.appendChild(grid);
  } else if (q.type === 'text') {
    var input = el('input', 'form-input');
    input.type = 'text';
    input.placeholder = q.placeholder || '';
    input.value = value;
    input.oninput = function () {
      state.answers[q.id] = this.value;
      var nb = document.getElementById('wizard-q-next');
      if (nb) nb.disabled = q.required && !this.value.trim();
    };
    body.appendChild(input);
  } else if (q.type === 'textarea') {
    var ta = el('textarea', 'form-textarea');
    ta.rows = 4;
    ta.placeholder = q.placeholder || '';
    ta.value = value;
    ta.oninput = function () {
      state.answers[q.id] = this.value;
      var nb = document.getElementById('wizard-q-next');
      if (nb) nb.disabled = q.required && !this.value.trim();
    };
    body.appendChild(ta);
  }

  if (!q.required) {
    var note = el('p', 'muted mt-3');
    note.textContent = 'Optional. Skip if not relevant.';
    body.appendChild(note);
  }

  var actions = el('div', 'wizard-actions');
  actions.appendChild(makeBackBtn(function () {
    if (state.questionIndex > 0) state.questionIndex--;
    else state.step = 0;
    render();
  }));
  var nextBtn = makeNextBtn(function () {
    if (state.questionIndex < config.guidedQuestions.length - 1) {
      state.questionIndex++;
    } else {
      state.step = 2;
    }
    render();
  });
  nextBtn.id = 'wizard-q-next';
  nextBtn.disabled = q.required && !value.trim();
  actions.appendChild(nextBtn);
  body.appendChild(actions);
}

function renderStep2(body, config) {
  body.innerHTML =
    '<span class="opt-pill">Optional</span>' +
    '<h2 class="wizard-h2">Anything else worth adding?</h2>' +
    '<p class="wizard-intro">If you have additional context (notes, an outline, a few paragraphs), paste it below. Skip if not relevant.</p>' +
    '<div class="info-banner"><strong>A note on data.</strong> Anything you paste is sent directly from your browser to Anthropic for processing using your own API key. This site has no backend, the call never goes through any server we control. If your organization restricts sharing internal documents, paraphrase in your own words instead.</div>';

  var ta = el('textarea', 'form-textarea');
  ta.rows = 8;
  ta.placeholder = 'Notes, outline, additional context. Leave blank to skip.';
  ta.value = state.optionalContext;
  ta.oninput = function () { state.optionalContext = this.value; };
  body.appendChild(ta);

  var actions = el('div', 'wizard-actions');
  actions.appendChild(makeBackBtn(function () {
    state.step = 1;
    state.questionIndex = config.guidedQuestions.length - 1;
    render();
  }));
  actions.appendChild(makeNextBtn(function () { state.step = 3; render(); }));
  body.appendChild(actions);
}

function renderStep3(body, config) {
  body.innerHTML =
    '<h2 class="wizard-h2">Choose what to generate</h2>' +
    '<p class="wizard-intro">Pick the deliverables you want. Generating fewer outputs is faster. All are selected by default.</p>';

  config.outputTabs.forEach(function (tab) {
    var checked = state.selectedOutputs.indexOf(tab.id) !== -1;
    var btn = el('button', 'output-checkbox' + (checked ? ' checked' : ''));
    btn.type = 'button';
    btn.innerHTML =
      '<span class="output-check-box">' + (checked ? '✓' : '') + '</span>' +
      '<span style="flex:1;min-width:0;">' +
        '<span class="output-check-row"><span class="output-check-emoji">' + tab.emoji + '</span><span class="output-check-name">' + escapeHtml(tab.label) + '</span></span>' +
        '<p class="output-check-desc">' + escapeHtml(tab.description) + '</p>' +
      '</span>';
    btn.onclick = function () {
      var idx = state.selectedOutputs.indexOf(tab.id);
      if (idx >= 0) state.selectedOutputs.splice(idx, 1);
      else state.selectedOutputs.push(tab.id);
      render();
    };
    body.appendChild(btn);
  });

  if (state.selectedOutputs.length === 0) {
    var warn = el('p', 'mb-2');
    warn.style.color = 'var(--peach-400)';
    warn.style.fontSize = '0.85rem';
    warn.textContent = 'Select at least one deliverable to continue.';
    body.appendChild(warn);
  }

  var actions = el('div', 'wizard-actions');
  actions.appendChild(makeBackBtn(function () { state.step = 2; render(); }));

  var rightDiv = document.createElement('div');
  rightDiv.style.display = 'flex';
  rightDiv.style.alignItems = 'center';
  rightDiv.style.gap = '0.75rem';

  var counter = el('span', 'muted');
  counter.style.fontSize = '0.75rem';
  counter.textContent = state.selectedOutputs.length + ' of ' + config.outputTabs.length + ' selected';
  rightDiv.appendChild(counter);

  var goBtn = el('button', 'btn btn-cta');
  goBtn.type = 'button';
  goBtn.textContent = 'Generate';
  goBtn.disabled = state.selectedOutputs.length === 0;
  goBtn.onclick = function () { startGeneration(config); };
  rightDiv.appendChild(goBtn);
  actions.appendChild(rightDiv);
  body.appendChild(actions);
}

function makeNextBtn(onClick) {
  var btn = el('button', 'btn btn-primary');
  btn.type = 'button';
  btn.innerHTML = 'Next &rarr;';
  btn.onclick = onClick;
  return btn;
}

function makeBackBtn(onClick) {
  var btn = el('button', 'btn-text');
  btn.type = 'button';
  btn.innerHTML = '&larr; Back';
  btn.onclick = onClick;
  return btn;
}

/* ============================================================
   Generation flow
   ============================================================ */

function startGeneration(config) {
  state.error = null;
  state.output = null;
  state.truncationWarning = null;

  if (!hasApiKey()) {
    // Open the modal first; user must save key, then they re-click Generate.
    openApiKeyModal(function () {
      if (hasApiKey()) startGeneration(config);
    });
    return;
  }

  state.generating = true;
  render();

  var intake = {
    programName: state.programName,
    goal: state.goal,
    answers: state.answers,
    optionalContext: state.optionalContext,
    detailLevel: state.detailLevel,
    styleChoice: state.styleChoice,
    selectedOutputs: state.selectedOutputs
  };

  generate(config, intake).then(function (result) {
    state.output = result;
    state.outputActiveTab = (config.outputTabs.filter(function (t) {
      return state.selectedOutputs.indexOf(t.id) !== -1;
    })[0] || {}).id || null;
    state.outputViewMode = 'preview';
    state.generating = false;
    if (result._meta && (result._meta.truncated || (result._meta.missing_outputs && result._meta.missing_outputs.length > 0))) {
      state.truncationWarning = 'Some outputs were not fully generated due to length limits. Try selecting fewer deliverables or use High-level detail.';
    }
    render();
    setTimeout(function () {
      var el = document.getElementById('output');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }).catch(function (err) {
    state.error = classifyError(err);
    state.generating = false;
    render();
  });
}

function renderGeneratingState() {
  var card = el('div', 'generating-card');
  card.innerHTML =
    '<div class="spinner"></div>' +
    '<h2 class="generating-h2">Generating your deliverables</h2>' +
    '<p class="generating-text">Calling Anthropic with your input. This usually takes fifteen to forty-five seconds.</p>';
  return card;
}

function renderErrorState() {
  var card = el('div', 'error-card');
  card.innerHTML =
    '<h3 class="error-card-title">Something went wrong</h3>' +
    '<p class="error-card-text">' + escapeHtml(state.error) + '</p>';

  var btnRow = el('div', '');
  btnRow.style.display = 'flex';
  btnRow.style.flexWrap = 'wrap';
  btnRow.style.justifyContent = 'center';
  btnRow.style.gap = '0.75rem';

  var tryAgain = el('button', 'btn btn-danger btn-sm');
  tryAgain.textContent = 'Try again';
  tryAgain.onclick = function () { state.error = null; render(); };
  btnRow.appendChild(tryAgain);

  var keyBtn = el('button', 'btn btn-ghost btn-sm');
  keyBtn.innerHTML = '\u{1F511} Update API key';
  keyBtn.onclick = function () { openApiKeyModal(); };
  btnRow.appendChild(keyBtn);

  card.appendChild(btnRow);
  return card;
}

/* ============================================================
   View: Output viewer
   ============================================================ */

function renderOutputViewer(config) {
  var visibleTabs = config.outputTabs.filter(function (t) {
    return state.selectedOutputs.indexOf(t.id) !== -1;
  });
  if (!state.outputActiveTab) state.outputActiveTab = visibleTabs[0] && visibleTabs[0].id;

  var viewer = el('div', 'output-viewer');
  viewer.id = 'output';

  var summary = (state.output.summary || {});
  var programName = config.programLabel ? summary[config.programLabel] : '';
  var rag = config.ragLabel ? summary[config.ragLabel] : '';

  var summaryHtml = '<div class="output-summary"><div class="output-summary-row"><div>' +
    '<div class="output-summary-label">Deliverables for</div>' +
    '<h3 class="output-summary-name">' + escapeHtml(programName || 'Your project') + '</h3>' +
    '</div>';
  if (rag && (rag === 'G' || rag === 'A' || rag === 'R')) {
    summaryHtml += '<span class="output-rag ' + rag + '">Status: ' + rag + '</span>';
  }
  summaryHtml += '</div>';

  var pillEntries = Object.keys(summary).filter(function (k) {
    return k !== config.programLabel && k !== config.ragLabel && k !== 'rag_reason';
  }).slice(0, 5);
  if (pillEntries.length > 0) {
    summaryHtml += '<div class="output-summary-pills">';
    pillEntries.forEach(function (k) {
      summaryHtml += '<span class="output-summary-pill"><strong>' + escapeHtml(String(summary[k])) + '</strong>' + escapeHtml(k.replace(/_/g, ' ')) + '</span>';
    });
    summaryHtml += '</div>';
  }
  summaryHtml += '</div>';

  // Tabs
  var tabsHtml = '<div class="output-tabs">';
  visibleTabs.forEach(function (t) {
    tabsHtml += '<button class="output-tab' + (state.outputActiveTab === t.id ? ' active' : '') + '" data-tab="' + t.id + '">' +
      '<span>' + t.emoji + '</span>' + escapeHtml(t.label) + '</button>';
  });
  tabsHtml += '</div>';

  // Action bar + content
  var activeTab = visibleTabs.filter(function (t) { return t.id === state.outputActiveTab; })[0] || visibleTabs[0];
  var activeContent = (state.output[activeTab.contentKey] || '');

  var actionsHtml = '<div class="output-actions">' +
    '<div class="output-actions-desc">' + escapeHtml(activeTab.description) + '</div>' +
    '<div class="output-actions-buttons">' +
      '<div class="action-toggle">' +
        '<button class="' + (state.outputViewMode === 'preview' ? 'active' : '') + '" data-mode="preview">Preview</button>' +
        '<button class="' + (state.outputViewMode === 'raw' ? 'active' : '') + '" data-mode="raw">Raw</button>' +
      '</div>' +
      '<button class="action-btn" data-act="copy">\u{1F4CB} Copy</button>';

  // Download buttons depend on tab format
  if (activeTab.format === 'csv' || activeTab.format === 'table') {
    actionsHtml += '<button class="action-btn action-btn-primary" data-act="csv">\u{2B07} CSV</button>';
    actionsHtml += '<button class="action-btn" data-act="md">\u{2B07} Markdown</button>';
  } else if (activeTab.format === 'document') {
    actionsHtml += '<button class="action-btn action-btn-primary" data-act="md">\u{2B07} Markdown</button>';
    actionsHtml += '<button class="action-btn" data-act="txt">\u{2B07} Text</button>';
  } else if (activeTab.format === 'email') {
    actionsHtml += '<button class="action-btn action-btn-primary" data-act="txt">\u{2B07} Text</button>';
    actionsHtml += '<button class="action-btn" data-act="md">\u{2B07} Markdown</button>';
  }
  actionsHtml += '</div></div>';

  // Content
  var contentHtml;
  if (state.outputViewMode === 'preview') {
    contentHtml = '<div class="output-content"><div class="md">' + (activeContent ? renderMarkdown(activeContent) : '<p class="muted">(no content)</p>') + '</div></div>';
  } else {
    contentHtml = '<pre class="output-content output-content-raw">' + escapeHtml(activeContent || '(no content)') + '</pre>';
  }

  viewer.innerHTML = summaryHtml + tabsHtml + actionsHtml + contentHtml;

  // Wire up events
  var basename = safeFilename(programName, activeTab.id, '');
  basename = basename.replace(/\.$/, '');

  viewer.querySelectorAll('.output-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.outputActiveTab = this.getAttribute('data-tab');
      render();
    });
  });

  viewer.querySelectorAll('[data-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.outputViewMode = this.getAttribute('data-mode');
      render();
    });
  });

  viewer.querySelectorAll('[data-act]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var act = this.getAttribute('data-act');
      if (act === 'copy') {
        navigator.clipboard && navigator.clipboard.writeText(activeContent);
        var orig = this.innerHTML;
        this.innerHTML = '✓ Copied';
        var that = this;
        setTimeout(function () { that.innerHTML = orig; }, 1500);
      } else if (act === 'csv') {
        var csv = activeTab.format === 'csv' ? activeContent : markdownTableToCSV(activeContent);
        downloadAsCSV(csv, basename);
      } else if (act === 'md') {
        downloadAsMD(activeContent, basename);
      } else if (act === 'txt') {
        downloadAsTXT(activeContent, basename);
      }
    });
  });

  return viewer;
}

/* ============================================================
   API key modal
   ============================================================ */

var modalOnClose = null;

function openApiKeyModal(onClose) {
  modalOnClose = onClose || null;
  var modal = document.getElementById('api-key-modal');
  modal.hidden = false;
  document.getElementById('api-key-input').value = '';
  document.getElementById('api-key-error').hidden = true;
  document.getElementById('api-endpoint-input').value = getApiEndpoint() === 'https://api.anthropic.com' ? '' : getApiEndpoint();
  document.getElementById('api-key-clear').hidden = !hasApiKey();
  setTimeout(function () { document.getElementById('api-key-input').focus(); }, 50);
}

function closeApiKeyModal() {
  document.getElementById('api-key-modal').hidden = true;
  if (modalOnClose) {
    var fn = modalOnClose;
    modalOnClose = null;
    fn();
  }
}

function wireModal() {
  var modal = document.getElementById('api-key-modal');
  modal.querySelectorAll('[data-modal-close]').forEach(function (b) {
    b.addEventListener('click', closeApiKeyModal);
  });

  document.getElementById('api-key-save').addEventListener('click', function () {
    var input = document.getElementById('api-key-input');
    var rememberCheck = document.getElementById('api-key-remember');
    var endpointInput = document.getElementById('api-endpoint-input');
    var errEl = document.getElementById('api-key-error');
    var trimmed = input.value.trim();
    if (!trimmed) {
      errEl.textContent = 'Please paste an Anthropic API key.';
      errEl.hidden = false;
      return;
    }
    if (!looksLikeAnthropicKey(trimmed)) {
      errEl.textContent = 'That does not look like a valid Anthropic API key. Keys start with sk-ant- and you can copy yours from console.anthropic.com.';
      errEl.hidden = false;
      return;
    }
    setApiKey(trimmed, !!rememberCheck.checked);
    setApiEndpoint(endpointInput.value);
    closeApiKeyModal();
    updateApiKeyBadge();
  });

  document.getElementById('api-key-clear').addEventListener('click', function () {
    clearApiKey();
    document.getElementById('api-key-clear').hidden = true;
    updateApiKeyBadge();
  });

  document.getElementById('api-key-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') document.getElementById('api-key-save').click();
  });

  document.getElementById('api-key-btn').addEventListener('click', function () { openApiKeyModal(); });
}

function updateApiKeyBadge() {
  var btn = document.getElementById('api-key-btn');
  var label = document.getElementById('api-key-btn-label');
  if (hasApiKey()) {
    btn.classList.remove('api-key-badge-unset');
    btn.classList.add('api-key-badge-set');
    label.textContent = 'API key set';
  } else {
    btn.classList.add('api-key-badge-unset');
    btn.classList.remove('api-key-badge-set');
    label.textContent = 'Set API key';
  }
}

/* ============================================================
   Helpers
   ============================================================ */

function el(tag, cls) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

/* ============================================================
   Bootstrap
   ============================================================ */

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', function () {
  document.getElementById('footer-year').textContent = new Date().getFullYear();
  wireModal();
  render();
});
