import { useLanguage } from '../contexts/LanguageContext';
import { ClockIcon, StethoscopeIcon, SyncIcon, WifiIcon, WifiOffIcon } from './Icons';

export default function Header({ view, onViewChange, isOnline, isSyncing, pendingCount }) {
  const { t, language, toggleLanguage } = useLanguage();

  return (
    <header className="header">
      <div className="header-top">
        <div className="brand">
          <StethoscopeIcon size={22} />
          <span className="brand-name">{t('appName')}</span>
        </div>

        <div className="header-controls">
          <div className={`online-badge ${isOnline ? 'online-badge--online' : 'online-badge--offline'}`}>
            {isSyncing ? (
              <>
                <span className="spin"><SyncIcon size={13} /></span>
                <span className="online-badge__label">{t('status.syncing')}</span>
              </>
            ) : isOnline ? (
              <>
                <WifiIcon size={13} />
                <span className="online-badge__label online-badge__label--desktop">
                  {pendingCount > 0 ? t('status.pendingSync')(pendingCount) : t('status.online')}
                </span>
              </>
            ) : (
              <>
                <WifiOffIcon size={13} />
                <span className="online-badge__label">{t('status.offline')}</span>
              </>
            )}
          </div>

          <button
            className="lang-toggle"
            onClick={toggleLanguage}
            aria-label={`Switch to ${language === 'en' ? 'French' : 'English'}`}
          >
            <span className={language === 'en' ? 'lang-active' : ''}>EN</span>
            <span className="lang-divider">|</span>
            <span className={language === 'fr' ? 'lang-active' : ''}>FR</span>
          </button>
        </div>
      </div>

      <nav className="tab-nav" role="tablist">
        <button
          role="tab"
          aria-selected={view === 'triage'}
          className={`tab-btn ${view === 'triage' ? 'tab-btn--active' : ''}`}
          onClick={() => onViewChange('triage')}
        >
          <StethoscopeIcon size={17} />
          {t('nav.triage')}
        </button>
        <button
          role="tab"
          aria-selected={view === 'history'}
          className={`tab-btn ${view === 'history' ? 'tab-btn--active' : ''}`}
          onClick={() => onViewChange('history')}
        >
          <ClockIcon size={17} />
          {t('nav.history')}
          {pendingCount > 0 && !isOnline && (
            <span className="tab-badge">{pendingCount}</span>
          )}
        </button>
      </nav>
    </header>
  );
}
