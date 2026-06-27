import { useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  AmbulanceIcon,
  CheckCircleIcon,
  ClinicIcon,
  ClockIcon,
  FlagIcon,
  HomeIcon,
  SyncIcon,
  XIcon,
  ZapIcon,
} from './Icons';

const SEVERITY_META = {
  Low:       { className: 'severity-low',       Icon: CheckCircleIcon },
  Medium:    { className: 'severity-medium',    Icon: AlertTriangleIcon },
  High:      { className: 'severity-high',      Icon: ZapIcon },
  Emergency: { className: 'severity-emergency', Icon: AlertOctagonIcon },
};

const ACTION_META = {
  treat_locally:     { Icon: HomeIcon },
  refer_clinic:      { Icon: ClinicIcon },
  emergency_referral:{ Icon: AmbulanceIcon },
};

function formatDateLong(iso, lang) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      weekday: 'short', day: 'numeric', month: 'short',
      year: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

export default function CaseDetailModal({ caseData, onClose }) {
  const { t, language } = useLanguage();

  // Close on Escape key
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const sevMeta = SEVERITY_META[caseData.severity] ?? SEVERITY_META.Medium;
  const actMeta = ACTION_META[caseData.action] ?? ACTION_META.refer_clinic;
  const SevIcon = sevMeta.Icon;
  const ActIcon = actMeta.Icon;

  const answers = Array.isArray(caseData.answers) ? caseData.answers : [];
  const redFlags = Array.isArray(caseData.red_flags) ? caseData.red_flags : [];

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={t('case.detailTitle')}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>

        {/* Modal header */}
        <div className="modal-header">
          <span className="modal-title">{t('case.detailTitle')}</span>
          <button className="modal-close" onClick={onClose} aria-label={t('case.close')}>
            <XIcon size={20} />
          </button>
        </div>

        {/* Severity banner */}
        <div className={`severity-banner ${sevMeta.className}`}>
          <div className="severity-icon-wrap">
            <SevIcon size={26} />
          </div>
          <div className="severity-text">
            <span className="severity-label">{t('result.severity')}</span>
            <span className="severity-value">{t(`severity.${caseData.severity}`)}</span>
          </div>
        </div>

        <div className="modal-body">
          {/* Reported symptoms */}
          <div className="modal-section">
            <p className="section-eyebrow">{t('clarify.reported')}</p>
            <p className="modal-symptoms-text">{caseData.symptoms}</p>
          </div>

          {/* Follow-up Q&A */}
          {answers.length > 0 && (
            <div className="modal-section">
              <p className="section-eyebrow">{t('case.followUp')}</p>
              <div className="modal-qa-list">
                {answers.map((item, i) => (
                  <div key={i} className="modal-qa-item">
                    <p className="qa-question">{item.question}</p>
                    <p className="qa-answer">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommended action */}
          <div className="modal-section">
            <p className="section-eyebrow">{t('result.action')}</p>
            <div className={`action-chip action-chip--${caseData.action}`}>
              <ActIcon size={16} />
              <span>{t(`action.${caseData.action}`)}</span>
            </div>
            <p className="action-desc">{t(`action.${caseData.action}_desc`)}</p>
          </div>

          {/* Clinical guidance */}
          <div className="modal-section">
            <p className="section-eyebrow">{t('result.explanation')}</p>
            <p className="explanation-text">{caseData.explanation}</p>
          </div>

          {/* Red flags */}
          <div className="modal-section">
            <p className="section-eyebrow red-flags-heading">
              <FlagIcon size={12} />
              {t('result.redFlags')}
            </p>
            {redFlags.length > 0 ? (
              <ul className="red-flags-list">
                {redFlags.map((flag, i) => (
                  <li key={i} className="red-flag-item">
                    <span className="red-flag-dot" aria-hidden="true" />
                    {flag}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="no-red-flags">{t('result.noRedFlags')}</p>
            )}
          </div>

          {/* Footer meta */}
          <div className="modal-meta">
            <span className="modal-meta-item">
              <ClockIcon size={12} />
              {formatDateLong(caseData.created_at, language)}
            </span>
            <span className={`case-sync-badge ${caseData.synced ? 'synced' : 'pending'}`}>
              {caseData.synced ? <><SyncIcon size={11} />{t('history.synced')}</> : <><ClockIcon size={11} />{t('history.pending')}</>}
            </span>
          </div>
        </div>

        {/* Close button footer */}
        <div className="modal-footer">
          <button className="btn-primary btn-full" onClick={onClose}>
            {t('case.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
