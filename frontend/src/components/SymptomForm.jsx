import { useCallback, useRef, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { MicIcon, MicOffIcon, SendIcon, XIcon } from './Icons';

const MAX_CHARS = 2000;

export default function SymptomForm({ onSubmit, isLoading, error, initialSymptoms = '' }) {
  const [symptoms, setSymptoms] = useState(initialSymptoms);
  const textareaRef = useRef(null);
  const { t, language } = useLanguage();
  const { isListening, isSupported: voiceSupported, startListening, stopListening } = useVoiceInput(language);

  const handleVoice = useCallback(() => {
    if (isListening) {
      stopListening();
      return;
    }
    startListening((transcript) => {
      setSymptoms((prev) => {
        const separator = prev.trim() ? ' ' : '';
        return prev + separator + transcript;
      });
      textareaRef.current?.focus();
    });
  }, [isListening, startListening, stopListening]);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      onSubmit(symptoms.trim());
    },
    [symptoms, onSubmit]
  );

  const handleClear = useCallback(() => {
    setSymptoms('');
    textareaRef.current?.focus();
  }, []);

  const charCount = symptoms.length;
  const isOverLimit = charCount > MAX_CHARS;

  return (
    <form className="symptom-form" onSubmit={handleSubmit} noValidate>
      <div className="form-section">
        <label className="form-label" htmlFor="symptoms">
          {t('form.label')}
        </label>
        <p className="form-hint">{t('form.hint')}</p>

        <div className="textarea-wrapper">
          <textarea
            ref={textareaRef}
            id="symptoms"
            className={`symptom-textarea ${isOverLimit ? 'symptom-textarea--error' : ''} ${isListening ? 'symptom-textarea--listening' : ''}`}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder={t('form.placeholder')}
            rows={6}
            maxLength={MAX_CHARS + 100}
            disabled={isLoading}
            aria-describedby="char-count"
          />
          {isListening && (
            <div className="listening-indicator" aria-live="polite">
              <span className="pulse-dot" />
              {t('form.voiceListening')}
            </div>
          )}
        </div>

        <div className="form-meta">
          <span
            id="char-count"
            className={`char-count ${isOverLimit ? 'char-count--error' : ''}`}
          >
            {t('form.charCount')(charCount)}
          </span>
          {symptoms && (
            <button
              type="button"
              className="btn-ghost"
              onClick={handleClear}
              aria-label={t('form.clear')}
            >
              <XIcon size={14} />
              {t('form.clear')}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="form-error" role="alert">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          {error}
        </div>
      )}

      <div className="form-actions">
        {voiceSupported && (
          <button
            type="button"
            className={`btn-voice ${isListening ? 'btn-voice--active' : ''}`}
            onClick={handleVoice}
            disabled={isLoading}
            aria-label={isListening ? t('form.voiceStop') : t('form.voiceStart')}
            aria-pressed={isListening}
          >
            {isListening ? <MicOffIcon size={22} /> : <MicIcon size={22} />}
            <span>{isListening ? t('form.voiceStop') : t('form.voiceStart')}</span>
          </button>
        )}

        <button
          type="submit"
          className="btn-primary"
          disabled={isLoading || !symptoms.trim() || isOverLimit}
          aria-busy={isLoading}
        >
          {isLoading ? (
            <>
              <span className="btn-spinner" aria-hidden="true" />
              {t('form.submitting')}
            </>
          ) : (
            <>
              <SendIcon size={18} />
              {t('form.submit')}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
