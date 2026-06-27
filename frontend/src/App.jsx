import { useCallback, useState } from 'react';
import CaseLog from './components/CaseLog';
import ClarifyForm from './components/ClarifyForm';
import Header from './components/Header';
import SymptomForm from './components/SymptomForm';
import TriageCard from './components/TriageCard';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { fetchClarifyingQuestions, triageSymptoms } from './lib/api';
import { saveCase } from './lib/db';

// Stages: 'input' → 'clarifying' → 'result'
const STAGES = { INPUT: 'input', CLARIFYING: 'clarifying', RESULT: 'result' };

function AppContent() {
  const [stage, setStage] = useState(STAGES.INPUT);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Persisted across stages
  const [symptoms, setSymptoms] = useState('');
  const [questions, setQuestions] = useState([]);
  const [result, setResult] = useState(null);

  const { t, language } = useLanguage();
  const { isOnline, isSyncing, pendingCount, refreshPendingCount } = useOnlineStatus();

  // ── Step 1: symptoms submitted → fetch clarifying questions ──────────────
  const handleSymptomsSubmit = useCallback(
    async (symptomsText) => {
      if (!symptomsText) {
        setError(t('errors.noSymptoms'));
        return;
      }

      setSymptoms(symptomsText);
      setError(null);
      setIsLoading(true);

      try {
        const { questions: qs } = await fetchClarifyingQuestions(symptomsText, language);
        setQuestions(qs);
        setStage(STAGES.CLARIFYING);
      } catch (err) {
        setError(_classifyError(err, t, isOnline));
      } finally {
        setIsLoading(false);
      }
    },
    [language, isOnline, t]
  );

  // ── Step 2: answers submitted → fetch triage assessment ──────────────────
  const handleAnswersSubmit = useCallback(
    async (answers) => {
      setError(null);
      setIsLoading(true);

      try {
        const data = await triageSymptoms(symptoms, language, answers);
        const caseData = { ...data, symptoms, answers, language, synced: true };
        setResult(caseData);
        setStage(STAGES.RESULT);
        await saveCase(caseData);
        await refreshPendingCount();
      } catch (err) {
        const msg = _classifyError(err, t, isOnline);
        setError(msg);

        if (!isOnline || _isNetworkError(err)) {
          // Save what we know without AI result
          await saveCase({
            symptoms,
            severity: 'Unknown',
            action: 'refer_clinic',
            red_flags: [],
            explanation: language === 'fr'
              ? 'Hors ligne — analyse IA en attente de connexion.'
              : 'Offline — AI analysis pending connectivity.',
            answers,
            language,
            synced: false,
          });
          await refreshPendingCount();
        }
      } finally {
        setIsLoading(false);
      }
    },
    [symptoms, language, isOnline, t, refreshPendingCount]
  );

  // ── Navigation helpers ────────────────────────────────────────────────────
  const resetToInput = useCallback(() => {
    setStage(STAGES.INPUT);
    setSymptoms('');
    setQuestions([]);
    setResult(null);
    setError(null);
  }, []);

  const backToSymptoms = useCallback(() => {
    setStage(STAGES.INPUT);
    setQuestions([]);
    setError(null);
    // symptoms stays populated so the textarea is pre-filled
  }, []);

  const handleTabChange = useCallback(
    (view) => {
      // Allow tab switch at any stage without clearing case data in history
      if (view !== 'history') resetToInput();
    },
    [resetToInput]
  );

  // ── Render ────────────────────────────────────────────────────────────────
  const [view, setView] = useState('triage');

  const handleViewChange = useCallback(
    (v) => {
      setView(v);
      if (v === 'triage') resetToInput();
    },
    [resetToInput]
  );

  return (
    <div className="app">
      <Header
        view={view}
        onViewChange={handleViewChange}
        isOnline={isOnline}
        isSyncing={isSyncing}
        pendingCount={pendingCount}
      />

      <main className="main-content" role="main">
        {view === 'history' ? (
          <CaseLog />
        ) : stage === STAGES.INPUT ? (
          <SymptomForm
            initialSymptoms={symptoms}
            onSubmit={handleSymptomsSubmit}
            isLoading={isLoading}
            error={error}
          />
        ) : stage === STAGES.CLARIFYING ? (
          <ClarifyForm
            symptoms={symptoms}
            questions={questions}
            onSubmit={handleAnswersSubmit}
            onBack={backToSymptoms}
            isLoading={isLoading}
            error={error}
          />
        ) : (
          <TriageCard result={result} onReset={resetToInput} />
        )}
      </main>

      <footer className="disclaimer-bar" role="contentinfo">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
        {t('disclaimer')}
      </footer>
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────
function _isNetworkError(err) {
  const m = err?.message ?? '';
  return m.includes('Failed to fetch') || m.includes('NetworkError') || m.includes('fetch');
}

function _classifyError(err, t, isOnline) {
  const msg = err?.message ?? '';
  if (!isOnline || _isNetworkError(err)) return t('errors.networkError');
  if (msg.includes('timed out') || msg.includes('504')) return t('errors.timeout');
  if (msg.includes('503') || msg.toLowerCase().includes('ollama')) return t('errors.aiUnavailable');
  return msg || t('errors.generic');
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
