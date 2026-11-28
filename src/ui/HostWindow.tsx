import { Button, MessageBar, MessageBarActions, MessageBarBody, Tooltip } from '@fluentui/react-components'
import { ArrowLeft16Regular, Dismiss16Regular, Settings16Regular, Subtract16Regular } from '@fluentui/react-icons'
import { memo, useCallback, useMemo, useState } from 'react'
import winboxIcon from '../assets/winbox.svg'
import { Dashboard } from './Dashboard'
import { hostMessage, type FrontendHost, type HostMessage, type ProfileCommand } from './host'
import { PageMotion } from './motion'
import { SettingsPage } from './SettingsPage'
import { textFor } from './text'
import type { ColorScheme, DashboardModel, LanguagePreference, Locale, Operation, SettingsModel, ThemeMode } from './types'
import { useHost } from './useHost'

const DashboardPage = memo(Dashboard)
const HostSettingsPage = memo(SettingsPage)

export interface AppearancePreferences {
  dark: boolean
  theme: ThemeMode
  scheme: ColorScheme
  language: LanguagePreference
  onTheme: (mode: ThemeMode) => void
  onScheme: (scheme: ColorScheme) => void
  onLanguage: (language: LanguagePreference) => void
}

export function HostWindow({ client, active = true, dark, theme, scheme, language, onTheme, onScheme, onLanguage }: AppearancePreferences & {
  client: FrontendHost
  active?: boolean
}) {
  const host = client.kind
  const locale: Locale = language === 'product' ? (host === 'desktop' ? 'en' : 'zh-Hans') : language
  const text = textFor(host, locale)
  const { snapshot, status, pending, execute, notice, setNotice } = useHost(client, active)
  const [showSettings, setShowSettings] = useState(false)
  const [settingsVisited, setSettingsVisited] = useState(false)
  const title = host === 'desktop' ? 'WinBox' : 'Sing WebUI'
  const pageLabel = showSettings ? text.home : text.settings
  const profileId = snapshot.activeProfileId
  const decode = useCallback((message: HostMessage) => hostMessage(message, text), [text])
  const logs = useMemo(() => snapshot.logs.map(({ time, level, message }) => `[${time}] [${level}] ${decode(message)}`), [snapshot.logs, decode])
  const dashboard = useMemo<DashboardModel>(() => {
    const time = snapshot.updatedAt ? Date.parse(snapshot.updatedAt) : NaN
    return {
      status, pending, mode: snapshot.mode, source: snapshot.source, profile: profileId ?? '', coreVersion: snapshot.coreVersion ?? '',
      traffic: snapshot.traffic, logs,
      updated: Number.isFinite(time) ? new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(time) : '',
    }
  }, [snapshot, status, pending, profileId, logs, locale])

  const loadConfiguration = useCallback((signal: AbortSignal) => client.readConfiguration(profileId, signal), [client, profileId])
  const onOperate = useCallback((operation: Operation) => { void execute(operation) }, [execute])
  const onProfile = useCallback((id: string) => { void execute({ kind: 'selectProfile', id }) }, [execute])
  const onProfileChange = useCallback((command: ProfileCommand) => execute(command), [execute])
  const onSaveSource = useCallback((address: string) => execute({ kind: 'saveSource', address }), [execute])
  const onSettings = useCallback((settings: SettingsModel) => { void execute({ kind: 'saveSettings', settings }) }, [execute])

  const toggleSettings = () => {
    if (!showSettings) setSettingsVisited(true)
    setShowSettings(!showSettings)
  }

  const windowAction = async (action: 'minimize' | 'close') => {
    try { await client.windowControls?.[action]() }
    catch { setNotice({ intent: 'error', message: { key: 'operationFailed' } }) }
  }

  return <div className={`winbox-shell host-${host}`} lang={locale}>
    <header className="winbox-titlebar">
      <div className="winbox-title"><img src={winboxIcon} className="winbox-logo" alt="" /><span>{title}</span></div>
      <div className="winbox-window-actions">
        <Tooltip content={pageLabel} relationship="label">
          <Button appearance="subtle" className="window-action" aria-label={pageLabel} icon={showSettings ? <ArrowLeft16Regular /> : <Settings16Regular />}
            onClick={toggleSettings} />
        </Tooltip>
        {host === 'desktop' && (client.windowControls ? <>
          <Button appearance="subtle" className="window-action" aria-label={text.minimize} icon={<Subtract16Regular />} onClick={() => { void windowAction('minimize') }} />
          <Button appearance="subtle" className="window-action" aria-label={text.close} icon={<Dismiss16Regular />} onClick={() => { void windowAction('close') }} />
        </> : <>
          <span className="window-action" aria-hidden="true"><Subtract16Regular /></span>
          <span className="window-action" aria-hidden="true"><Dismiss16Regular /></span>
        </>)}
      </div>
    </header>
    <div className="winbox-page-frame">
      <PageMotion visible={!showSettings} appear>
        <div className="winbox-page" inert={showSettings}>
          <DashboardPage host={host} language={locale} dark={dark} model={dashboard} loadConfiguration={loadConfiguration}
            profiles={snapshot.profiles} canRestore={snapshot.canRestoreConfiguration} canOpenDashboard={snapshot.canOpenDashboard} canManageProfiles={snapshot.canManageProfiles}
            onOperate={onOperate} onProfile={onProfile} onSaveSource={onSaveSource} onProfileChange={onProfileChange} />
        </div>
      </PageMotion>
      {settingsVisited && <PageMotion visible={showSettings} appear>
        <div className="winbox-page" inert={!showSettings}>
          <HostSettingsPage host={host} locale={locale} language={language} appVersion={client.appVersion} platform={client.platform} coreVersion={snapshot.coreVersion ?? '—'}
            theme={theme} scheme={scheme} settings={snapshot.settings} onTheme={onTheme} onScheme={onScheme} onLanguage={onLanguage}
            onSettings={onSettings} disabled={Boolean(pending) || status === 'loading' || status === 'unavailable' || status === 'recovering'} />
        </div>
      </PageMotion>}
      {notice && <div className="dashboard-notice">
        <MessageBar intent={notice.intent} role={notice.intent === 'error' ? 'alert' : 'status'}>
          <MessageBarBody>{decode(notice.message)}</MessageBarBody>
          <MessageBarActions containerAction={<Button appearance="subtle" size="small" icon={<Dismiss16Regular />} aria-label={text.close} onClick={() => setNotice(null)} />} />
        </MessageBar>
      </div>}
    </div>
  </div>
}
