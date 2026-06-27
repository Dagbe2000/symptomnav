import { useLanguage } from '../contexts/LanguageContext';
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  AmbulanceIcon,
  CheckCircleIcon,
  ClinicIcon,
  FlagIcon,
  HomeIcon,
  PlusIcon,
  ZapIcon,
} from './Icons';

const SEVERITY_META = {
  Low: {
    className: 'severity-low',
    Icon: CheckCircleIcon,
  },
  Medium: {
    className: 'severity-medium',
    Icon: AlertTriangleIcon,
  },
  High: {
    className: 'severity-high',
    Icon: ZapIcon,
  },
  Emergency: {
    className: 'severity-emergency',
    Icon: AlertOctagonIcon,
  },
};

const ACTION_META = {
  treat_locally: { Icon: HomeIcon },
  refer_clinic: { Icon: ClinicIcon },
  emergency_referral: { Icon: AmbulanceIcon },
};

export default function TriageCard({ result, onReset }) {
  const { t } = useLanguage();
  const { severity, action, red_flags, explanation, symptoms } = result;

  const severityMeta = SEVERITY_META[severity] ?? SEVERITY_META.Medium;
  const actionMeta = ACTION_META[action] ?? ACTION_META.refer_clinic;
  const SeverityIcon = severityMeta.Icon;
  const ActionIcon = actionMeta.Icon;

  return (
    <div className="triage-card">
      {/* Severity Banner */}
      <div className={`severity-banner ${severityMeta.className}`}>
        <div className="severity-icon-wrap">
          <SeverityIcon size={28} />
        </div>
        <div className="severity-text">
          <span className="severity-label">{t('result.severity')}</span>
          <span className="severity-value">{t(`severity.${severity}`)}</span>
        </div>
      </div>

      <div className="card-body">
        {/* Reported symptoms (truncated) */}
        {symptoms && (
          <div className="card-section card-section--symptoms">
            <p className="section-eyebrow">Reported Symptoms</p>
            <p className="symptoms-text">{symptoms.length > 180 ? symptoms.slice(0, 180) + '…' : symptoms}</p>
          </div>
        )}

        {/* Recommended Action */}
        <div className="card-section">
          <p className="section-eyebrow">{t('result.action')}</p>
          <div className={`action-chip action-chip--${action}`}>
            <ActionIcon size={18} />
            <span>{t(`action.${action}`)}</span>
          </div>
          <p className="action-desc">{t(`action.${action}_desc`)}</p>
        </div>

        {/* Clinical Guidance */}
        <div className="card-section">
          <p className="section-eyebrow">{t('result.explanation')}</p>
          <p className="explanation-text">{explanation}</p>
        </div>

        {/* Red Flags */}
        <div className="card-section">
          <p className="section-eyebrow red-flags-heading">
            <FlagIcon size={13} />
            {t('result.redFlags')}
          </p>
          {red_flags && red_flags.length > 0 ? (
            <ul className="red-flags-list">
              {red_flags.map((flag, i) => (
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

        {/* Case logged notice */}
        <p className="case-logged-note">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          {t('result.caseLogged')}
        </p>
      </div>

      {/* Footer Action */}
      <div className="card-footer">
        <button className="btn-primary btn-full" onClick={onReset}>
          <PlusIcon size={18} />
          {t('result.newCase')}
        </button>
      </div>
    </div>
  );
}
