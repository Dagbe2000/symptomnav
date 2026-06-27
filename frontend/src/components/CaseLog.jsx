import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useLanguage } from '../contexts/LanguageContext';
import { deleteCase, getRecentCases } from '../lib/db';
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  SyncIcon,
  ZapIcon,
} from './Icons';
import CaseDetailModal from './CaseDetailModal';

const SEVERITY_ICONS = {
  Low: CheckCircleIcon,
  Medium: AlertTriangleIcon,
  High: ZapIcon,
  Emergency: AlertOctagonIcon,
};

const SEVERITY_CLASSES = {
  Low: 'severity-low',
  Medium: 'severity-medium',
  High: 'severity-high',
  Emergency: 'severity-emergency',
};

function formatDate(iso, lang) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

function CaseItem({ c, lang, t, onView, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const SevIcon = SEVERITY_ICONS[c.severity] ?? AlertTriangleIcon;
  const sevClass = SEVERITY_CLASSES[c.severity] ?? 'severity-medium';

  const handleDelete = () => {
    onDelete(c.id);
    setConfirming(false);
  };

  return (
    <article className="case-item">
      <div className={`case-severity-dot ${sevClass}`}>
        <SevIcon size={14} />
      </div>

      <div className="case-body">
        <div className="case-header-row">
          <span className={`case-severity-label ${sevClass}`}>
            {t(`severity.${c.severity}`)}
          </span>
          <span className={`case-sync-badge ${c.synced ? 'synced' : 'pending'}`}>
            {c.synced
              ? <><SyncIcon size={11} />{t('history.synced')}</>
              : <><ClockIcon size={11} />{t('history.pending')}</>
            }
          </span>
        </div>

        <p className="case-symptoms">
          {c.symptoms.length > 120 ? c.symptoms.slice(0, 120) + '…' : c.symptoms}
        </p>

        <p className="case-action">{t(`action.${c.action}`)}</p>

        <p className="case-date">
          <ClockIcon size={11} />
          {formatDate(c.created_at, lang)}
        </p>

        {/* Action row */}
        <div className="case-actions">
          {confirming ? (
            <>
              <button
                className="case-action-btn case-action-btn--cancel"
                onClick={() => setConfirming(false)}
              >
                {t('case.cancelDelete')}
              </button>
              <button
                className="case-action-btn case-action-btn--danger"
                onClick={handleDelete}
              >
                {t('case.confirmDelete')}
              </button>
            </>
          ) : (
            <>
              <button
                className="case-action-btn case-action-btn--view"
                onClick={() => onView(c)}
              >
                {t('case.view')}
              </button>
              <button
                className="case-action-btn case-action-btn--delete"
                onClick={() => setConfirming(true)}
              >
                {t('case.delete')}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default function CaseLog() {
  const { t, language } = useLanguage();
  const cases = useLiveQuery(() => getRecentCases(100), []);
  const [selectedCase, setSelectedCase] = useState(null);

  const handleDelete = async (id) => {
    await deleteCase(id);
    // If the modal is showing this case, close it
    if (selectedCase?.id === id) setSelectedCase(null);
  };

  return (
    <>
      <div className="case-log">
        <div className="case-log-header">
          <h2 className="case-log-title">{t('history.title')}</h2>
          {cases?.length > 0 && (
            <span className="case-count">
              {cases.length} {cases.length === 1 ? 'case' : 'cases'}
            </span>
          )}
        </div>

        {!cases ? (
          <div className="log-loading">
            <span className="btn-spinner btn-spinner--dark" />
          </div>
        ) : cases.length === 0 ? (
          <div className="log-empty">
            <ClockIcon size={40} />
            <p className="log-empty-title">{t('history.empty')}</p>
            <p className="log-empty-hint">{t('history.emptyHint')}</p>
          </div>
        ) : (
          <div className="case-list">
            {cases.map((c) => (
              <CaseItem
                key={c.id}
                c={c}
                lang={language}
                t={t}
                onView={setSelectedCase}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {selectedCase && (
        <CaseDetailModal
          caseData={selectedCase}
          onClose={() => setSelectedCase(null)}
        />
      )}
    </>
  );
}
