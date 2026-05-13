import { create } from 'zustand';

function genId() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('dm_theme', theme);
}

const savedTheme = localStorage.getItem('dm_theme') || 'dark';
applyTheme(savedTheme);

const useStore = create((set, get) => ({
  // Session
  sessionId:    genId(),    // frontend session ID (used for socket rooms, MongoDB)
  csvSessionId: null,       // ← backend session ID returned after CSV upload
  dataSource:   'demo',     // 'demo' | 'csv'
  csvFilename:  null,
  csvSchema:    null,
  csvColumns:   [],

  // UI State
  isLoading:   false,
  progress:    { step: '', pct: 0, message: '' },
  error:       null,
  language:    'en',
  sidebarOpen: true,
  sqlVisible:  false,
  theme:       savedTheme,

  // Dashboard Data
  currentResult: null,
  chatMessages:  [],
  sessions:      [],

  // ── Actions ────────────────────────────────────────────────────────────
  setSessionId:   (id) => set({ sessionId: id }),
  setDataSource:  (src) => set({ dataSource: src }),

  // Called after successful CSV upload
  // filename, schema, backendSessionId, columns
  setCsvData: (filename, schema, backendSessionId, columns = []) => {
    set({
      csvFilename:  filename,
      csvSchema:    schema,
      csvSessionId: backendSessionId,  // ← CRITICAL: this is what backend used to store the DB
      csvColumns:   columns,
      dataSource:   'csv',
    });
  },

  clearCsvData: () => set({
    csvFilename:  null,
    csvSchema:    null,
    csvSessionId: null,
    csvColumns:   [],
    dataSource:   'demo',
  }),

  setLoading:    (v) => set({ isLoading: v }),
  setProgress:   (p) => set({ progress: p }),
  setError:      (e) => set({ error: e }),
  setLanguage:   (l) => set({ language: l }),
  setSidebarOpen:(v) => set({ sidebarOpen: v }),
  setSqlVisible: (v) => set({ sqlVisible: v }),
  setResult:     (r) => set({ currentResult: r }),

  setTheme: (theme) => { applyTheme(theme); set({ theme }); },

  addChatMessage: (msg) => set(state => ({
    chatMessages: [...state.chatMessages, { ...msg, id: genId(), timestamp: new Date() }]
  })),

  clearChat: () => set({ chatMessages: [], currentResult: null, sessionId: genId() }),
  setSessions: (s) => set({ sessions: s }),
}));

export default useStore;
