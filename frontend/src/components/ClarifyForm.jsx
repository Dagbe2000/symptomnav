import { useCallback, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { MicIcon, MicOffIcon, SendIcon } from './Icons';

export default function ClarifyForm({ symptoms, questions, onSubmit, onBack, isLoading, error }) {
  const { t, language } = useLanguage();
  const [answers, setAnswers] = useState(() => questions.map(() => ''));
  const [activeVoiceIdx, setActiveVoiceIdx] = useState(null);
  const [validationError, setValidationError] = useState(null);

  const { isListening, isSupported: voiceSupported, startListening, stopListening } = useVoiceInput(language);

  const setAnswer = useCallback((index, value) => {
    setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)));
    setValidationError(null);
  }, []);

  const handleVoice = useCallback(
    (index) => {
      if (isListening) {
        stopListening();
        setActiveVoiceIdx(null);
        return;
      }
      setActiveVoiceIdx(index);
      startListening((transcript) => {
        setAnswers((prev) =>
          prev.map((a, i) => {
            if (i !== index) return a;
            return a.trim() ? `${a} ${transcript}` : transcript;
          })
        );
        setActiveVoiceIdx(null);
        setValidationError(null);
      });
    },
    [isListening, startListening, stopListening]
  );

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const unanswered = answers.some((a) => !a.trim());
      if (unanswered) {
        setValidationError(t('clarify.answerRequired'));
        return;
      }
      const pairs = questions.map((q, i) => ({ question: q, answer: answers[i].trim() }));
      onSubmit(pairs);
    },
    [answers, questions, onSubmit, t]
  );

  const truncatedSymptoms =
    symptoms.length > 160 ? symptoms.slice(0, 160) + '…' : symptoms;

  return (
    <form className="clarify-form" onSubmit={handleSubmit} noValidate>
      {/* Header */}
      <div className="clarify-header">
        <button type="button" className="btn-back" onClick={onBack} disabled={isLoading}>
          {t('clarify.back')}
        </button>
        <div className="clarify-title-block">
          <h2 className="clarify-title">{t('clarify.title')}</h2>
          <p className="clarify-subtitle">{t('clarify.subtitle')}</p>
        </div>
      </div>

      {/* Reported symptoms recap */}
      <div className="clarify-symptoms-recap">
        <span className="recap-label">{t('clarify.reported')}</span>
        <p className="recap-text">{truncatedSymptoms}</p>
      </div>

      {/* Questions */}
      <div className="clarify-questions">
        {questions.map((question, index) => {
          const isVoiceActive = isListening && activeVoiceIdx === index;
          return (
            <div key={index} className="question-card">
              <div className="question-meta">
                <span className="question-number">
                  {t('clarify.questionOf')(index + 1, questions.length)}
                </span>
              </div>
              <p className="question-text">{question}</p>
              <div className="answer-row">
                <textarea
                  className={`answer-input ${isVoiceActive ? 'answer-input--listening' : ''} ${
                    validationError && !answers[index].trim() ? 'answer-input--error' : ''
                  }`}
                  value={answers[index]}
                  onChange={(e) => setAnswer(index, e.target.value)}
                  placeholder={t('clarify.answerPlaceholder')}
                  rows={2}
                  disabled={isLoading}
                  aria-label={`Answer to: ${question}`}
                />
                {voiceSupported && (
                  <button
                    type="button"
                    className={`btn-voice-sm ${isVoiceActive ? 'btn-voice-sm--active' : ''}`}
                    onClick={() => handleVoice(index)}
                    disabled={isLoading || (isListening && activeVoiceIdx !== index)}
                    aria-label={isVoiceActive ? t('form.voiceStop') : t('clarify.voiceAnswer')}
                    aria-pressed={isVoiceActive}
                  >
                    {isVoiceActive ? <MicOffIcon size={18} /> : <MicIcon size={18} />}
                  </button>
                )}
              </div>
              {isVoiceActive && (
                <div className="listening-indicator" aria-live="polite">
                  <span className="pulse-dot" />
                  {t('form.voiceListening')}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Validation / API error */}
      {(validationError || error) && (
        <div className="form-error" role="alert">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          {validationError || error}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        className="btn-primary btn-full"
        disabled={isLoading}
        aria-busy={isLoading}
      >
        {isLoading ? (
          <>
            <span className="btn-spinner" aria-hidden="true" />
            {t('clarify.submitting')}
          </>
        ) : (
          <>
            <SendIcon size={18} />
            {t('clarify.submit')}
          </>
        )}
      </button>
    </form>
  );
}
