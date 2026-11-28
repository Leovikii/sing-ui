import { Dropdown, Option, Switch } from '@fluentui/react-components'
import { Color16Regular, Info16Regular, Settings16Regular } from '@fluentui/react-icons'
import { ExpandMotion } from './motion'
import { textFor } from './text'
import type { ColorScheme, Host, LanguagePreference, Locale, SettingsModel, ThemeMode } from './types'

interface SettingsProps {
  host: Host
  locale: Locale
  language: LanguagePreference
  appVersion: string
  coreVersion: string
  platform: string
  theme: ThemeMode
  scheme: ColorScheme
  settings: SettingsModel
  onTheme: (theme: ThemeMode) => void
  onScheme: (scheme: ColorScheme) => void
  onLanguage: (language: LanguagePreference) => void
  onSettings: (settings: SettingsModel) => void
  disabled: boolean
}

function SettingChoice<T extends string>({ label, value, values, onChange, disabled }: {
  label: string
  value: T
  values: ReadonlyArray<readonly [T, string]>
  onChange: (value: T) => void
  disabled?: boolean
}) {
  return <div className="setting-row">
    <span>{label}</span>
    <Dropdown className="setting-select" button={{ className: 'profile-dropdown-button' }} listbox={{ className: 'profile-listbox' }} appearance="outline" size="small"
      aria-label={label} value={values.find(item => item[0] === value)?.[1]} selectedOptions={[value]} disabled={disabled}
      onOptionSelect={(_, data) => {
        const option = values.find(item => item[0] === data.optionValue)
        if (option) onChange(option[0])
      }}>
      {values.map(([key, text]) => <Option key={key} value={key}>{text}</Option>)}
    </Dropdown>
  </div>
}

export function SettingsPage({ host, locale, language, appVersion, coreVersion, platform, theme, scheme, settings, onTheme, onScheme, onLanguage, onSettings, disabled }: SettingsProps) {
  const text = textFor(host, locale)
  return <div className="settings-page">
    <section className="settings-card">
      <h2 className="section-title settings-heading"><Info16Regular aria-hidden="true" />{text.about}</h2>
      <div className="setting-row"><span>{text.platform}</span><span className="secondary-text">{platform}</span></div>
      <div className="setting-row"><span>{text.appVersion}</span><span className="secondary-text">{appVersion}</span></div>
      <div className="setting-row"><span>{text.core}</span><span className="secondary-text">{coreVersion}</span></div>
    </section>
    <section className="settings-card">
      <h2 className="section-title settings-heading"><Settings16Regular aria-hidden="true" />{text.general}</h2>
      {host === 'desktop' ? <>
        <SettingChoice label={text.autoConnect} value={settings.autoConnect} values={[["smart", text.smart], ["always", text.always], ["off", text.off]]} disabled={disabled}
          onChange={autoConnect => onSettings({ ...settings, autoConnect })} />
        <SettingChoice label={text.onClose} value={settings.onClose} values={[["ask", text.ask], ["tray", text.tray], ["quit", text.quit]]} disabled={disabled}
          onChange={onClose => onSettings({ ...settings, onClose })} />
      </> : <>
        <div className="setting-row"><span>{text.autostart}</span><Switch aria-label={text.autostart} checked={settings.autostart} disabled={disabled}
          onChange={(_, data) => onSettings({ ...settings, autostart: data.checked })} /></div>
        <ExpandMotion visible={settings.autostart} unmountOnExit>
          <div className="expand-content" inert={!settings.autostart} aria-hidden={!settings.autostart}>
            <div className="setting-row"><span>{text.startupDelay}</span><Switch aria-label={text.startupDelay} checked={settings.startupDelay} disabled={disabled}
              onChange={(_, data) => onSettings({ ...settings, startupDelay: data.checked })} /></div>
          </div>
        </ExpandMotion>
      </>}
    </section>
    <section className="settings-card">
      <h2 className="section-title settings-heading"><Color16Regular aria-hidden="true" />{text.appearance}</h2>
      <SettingChoice label={text.theme} value={theme} values={[["system", text.system], ["light", text.light], ["dark", text.dark]]} onChange={onTheme} />
      <SettingChoice label={text.colors} value={scheme} values={[["pink", text.schemes.pink], ["mauve", text.schemes.mauve], ["blue", text.schemes.blue]]} onChange={onScheme} />
      <SettingChoice label={text.language} value={language} values={[["product", text.productDefault], ["zh-Hans", "简体中文"], ["en", "English"]]} onChange={onLanguage} />
    </section>
  </div>
}
