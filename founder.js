/**
 * Founder utility layer — profile, readiness, memory vault, session history
 */
(function (global) {
  const PROFILE_KEY = 'igt-founder-profile';
  const PROGRESS_KEY = 'igt-founder-progress';
  const MEMORY_KEY = 'igt-gbrain-memory';
  const HISTORY_KEY = 'igt-session-history';

  const STAGES = [
    { id: 'idea', label: 'Idea' },
    { id: 'building', label: 'Building' },
    { id: 'launched', label: 'Launched' },
    { id: 'revenue', label: 'Revenue' },
    { id: 'growth', label: 'Growth' },
  ];

  const FRAMEWORKS = {
    default: 'Lead with the answer → one proof point → why it matters.',
    product: 'What it is → for whom → the wedge.',
    traction: 'Number → time window → how it grew.',
    team: 'Who → why this team → why you’ll stick.',
    business: 'Who pays → for what → why now.',
    competition: 'Alternatives → your edge → why you win.',
    general: 'Insight → evidence → next move.',
  };

  function loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) {
        return { company: '', oneLiner: '', stage: 'building', traction: '', updatedAt: null };
      }
      return { ...JSON.parse(raw) };
    } catch (_) {
      return { company: '', oneLiner: '', stage: 'building', traction: '', updatedAt: null };
    }
  }

  function saveProfile( partial) {
    const next = { ...loadProfile(), ...partial, updatedAt: Date.now() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    return next;
  }

  function emptyProgress() {
    const byCategory = {};
    Object.keys(QUESTION_CATEGORIES).forEach((k) => {
      byCategory[k] = { seen: 0, sessions: 0 };
    });
    return {
      totalSessions: 0,
      totalQuestions: 0,
      liveSessions: 0,
      byCategory,
      lastSessionAt: null,
    };
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return emptyProgress();
      const saved = JSON.parse(raw);
      const base = emptyProgress();
      return {
        ...base,
        ...saved,
        byCategory: { ...base.byCategory, ...(saved.byCategory || {}) },
      };
    } catch (_) {
      return emptyProgress();
    }
  }

  function saveProgress(progress) {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return progress;
  }

  function recordSession({ mode, categories, questionCount }) {
    const progress = loadProgress();
    progress.totalSessions += 1;
    progress.totalQuestions += questionCount || 0;
    progress.lastSessionAt = Date.now();
    if (mode === 'live') progress.liveSessions += 1;
    (categories || []).forEach((cat) => {
      if (!progress.byCategory[cat]) progress.byCategory[cat] = { seen: 0, sessions: 0 };
      progress.byCategory[cat].seen += 1;
      progress.byCategory[cat].sessions += 1;
    });
    saveProgress(progress);

    const history = loadHistory();
    history.unshift({
      at: Date.now(),
      mode: mode || 'classic',
      questionCount: questionCount || 0,
      categories: categories || [],
    });
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 30)));
    return progress;
  }

  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function categoryReadiness(progress) {
    const rows = Object.keys(QUESTION_CATEGORIES).map((id) => {
      const seen = progress.byCategory[id]?.seen || 0;
      // Diminishing returns curve — 12+ reps ≈ strong for that topic
      const score = Math.min(100, Math.round((1 - Math.exp(-seen / 5)) * 100));
      return {
        id,
        label: QUESTION_CATEGORIES[id].label,
        seen,
        score,
      };
    });
    rows.sort((a, b) => a.score - b.score);
    return rows;
  }

  function overallReadiness(progress) {
    const rows = categoryReadiness(progress);
    if (!rows.length) return 0;
    return Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length);
  }

  function weakestCategories(n = 2) {
    return categoryReadiness(loadProgress()).slice(0, n).map((r) => r.id);
  }

  function loadMemories() {
    try {
      return JSON.parse(localStorage.getItem(MEMORY_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }

  function addMemories(notes) {
    if (!notes || !notes.length) return loadMemories();
    const all = loadMemories();
    const stamped = notes.filter(Boolean).map((text) => ({ text, at: Date.now() }));
    const next = [...stamped, ...all].slice(0, 40);
    localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
    return next;
  }

  function frameworkFor(category) {
    return FRAMEWORKS[category] || FRAMEWORKS.default;
  }

  function profilePromptBlock(profile) {
    const p = profile || loadProfile();
    if (!p.oneLiner && !p.company && !p.traction) {
      return 'Founder has not filed a brief yet. Interview them generally and demand a crisp one-liner.';
    }
    return [
      `Company: ${p.company || 'unnamed'}`,
      `One-liner: ${p.oneLiner || 'missing'}`,
      `Stage: ${p.stage || 'unknown'}`,
      `Traction note: ${p.traction || 'not provided'}`,
    ].join('\n');
  }

  function nextActionCopy(progress) {
    const weak = categoryReadiness(progress)[0];
    if (!progress.totalSessions) {
      return 'File your founder brief, then run a 10-question timed drill.';
    }
    if (progress.liveSessions < 1) {
      return 'You’ve drilled solo — try one iGT Live partner session next.';
    }
    if (weak && weak.score < 40) {
      return `Your softest area is ${weak.label}. Drill it for 10 reps.`;
    }
    return 'Keep compounding — another Live session will sharpen receipts.';
  }

  global.FounderKit = {
    STAGES,
    FRAMEWORKS,
    loadProfile,
    saveProfile,
    loadProgress,
    recordSession,
    categoryReadiness,
    overallReadiness,
    weakestCategories,
    loadMemories,
    addMemories,
    frameworkFor,
    profilePromptBlock,
    nextActionCopy,
    loadHistory,
  };
})(window);
