import React, { useState } from 'react';
import { AlertTriangle, Check, Save, Settings2, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { usePersistentState } from '../../hooks/usePersistentState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import { Field, Input, Select, Toggle } from '../../components/ui/Form';
import { LANGUAGES } from '../../lib/constants';

interface PlatformSettings {
  platformName: string;
  supportEmail: string;
  defaultLanguage: string;
  timezone: string;
  signupsEnabled: boolean;
  trialEnabled: boolean;
  outboundEnabled: boolean;
  campaignsEnabled: boolean;
  maintenanceMode: boolean;
  trialMinutes: string;
  maxAgentsPerWorkspace: string;
  maxConcurrentCalls: string;
  adminEmail: string;
  incidentAlerts: boolean;
}

const defaults: PlatformSettings = {
  platformName: 'Vayu Voice.ai',
  supportEmail: 'support@vayuvoice.ai',
  defaultLanguage: 'hi-IN',
  timezone: 'Asia/Kolkata',
  signupsEnabled: true,
  trialEnabled: true,
  outboundEnabled: true,
  campaignsEnabled: true,
  maintenanceMode: false,
  trialMinutes: '60',
  maxAgentsPerWorkspace: '20',
  maxConcurrentCalls: '50',
  adminEmail: 'admin@vayuvoice.ai',
  incidentAlerts: true,
};

export const AdminSettingsPage: React.FC = () => {
  const { appendLog } = useAdminData();
  const [settings, setSettings] = usePersistentState<PlatformSettings>('vayu_platform_settings_v1', defaults);
  const [saved, setSaved] = useState(false);

  const patch = <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  const save = () => {
    appendLog({ action: 'platform.settings.updated', target: 'Platform configuration', severity: 'info' });
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform settings"
        description="Global configuration for the Vayu Voice.ai deployment. Changes are audited."
        actions={
          <Button onClick={save} leftIcon={saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}>
            {saved ? 'Saved' : 'Save changes'}
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>General</CardTitle>
              <CardDescription>Branding and localization defaults.</CardDescription>
            </div>
            <Settings2 className="h-4 w-4 text-ink-300" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Platform name">
              <Input value={settings.platformName} onChange={(e) => patch('platformName', e.target.value)} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Support email">
                <Input type="email" value={settings.supportEmail} onChange={(e) => patch('supportEmail', e.target.value)} />
              </Field>
              <Field label="Admin notification email">
                <Input type="email" value={settings.adminEmail} onChange={(e) => patch('adminEmail', e.target.value)} />
              </Field>
              <Field label="Default language">
                <Select value={settings.defaultLanguage} onChange={(e) => patch('defaultLanguage', e.target.value)}>
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
                  ))}
                </Select>
              </Field>
              <Field label="Timezone">
                <Select value={settings.timezone} onChange={(e) => patch('timezone', e.target.value)}>
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="Asia/Dubai">Asia/Dubai</option>
                  <option value="Europe/London">Europe/London</option>
                  <option value="America/New_York">America/New_York</option>
                </Select>
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Feature access</CardTitle>
              <CardDescription>Enable or disable platform capabilities.</CardDescription>
            </div>
            <SlidersHorizontal className="h-4 w-4 text-ink-300" />
          </CardHeader>
          <CardContent className="divide-y divide-line">
            {[
              { key: 'signupsEnabled' as const, label: 'New signups', desc: 'Allow new accounts to register.' },
              { key: 'trialEnabled' as const, label: 'Free trial', desc: 'Offer trial minutes to new workspaces.' },
              { key: 'outboundEnabled' as const, label: 'Outbound calling', desc: 'Allow test dials and outbound flows.' },
              { key: 'campaignsEnabled' as const, label: 'Bulk campaigns', desc: 'Allow campaign creation and dispatch.' },
            ].map((f) => (
              <div key={f.key} className="py-3.5 first:pt-0 last:pb-0">
                <Toggle checked={settings[f.key]} onChange={(v) => patch(f.key, v)} label={f.label} description={f.desc} />
              </div>
            ))}
            <div className="py-3.5">
              <Toggle
                checked={settings.maintenanceMode}
                onChange={(v) => patch('maintenanceMode', v)}
                label="Maintenance mode"
                description="Show a maintenance notice and block new calls."
              />
              {settings.maintenanceMode && (
                <p className="mt-2 flex items-center gap-1.5 rounded-md border border-amber-100 bg-amber-50 px-2.5 py-2 text-[10.5px] text-amber-800">
                  <AlertTriangle className="h-3 w-3" /> All call dispatch and signups will be blocked while enabled.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Limits</CardTitle>
              <CardDescription>Default allowances applied to new workspaces.</CardDescription>
            </div>
            <ShieldCheck className="h-4 w-4 text-ink-300" />
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <Field label="Trial minutes">
              <Input type="number" value={settings.trialMinutes} onChange={(e) => patch('trialMinutes', e.target.value)} />
            </Field>
            <Field label="Max agents / workspace">
              <Input type="number" value={settings.maxAgentsPerWorkspace} onChange={(e) => patch('maxAgentsPerWorkspace', e.target.value)} />
            </Field>
            <Field label="Max concurrent calls">
              <Input type="number" value={settings.maxConcurrentCalls} onChange={(e) => patch('maxConcurrentCalls', e.target.value)} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>How the platform reaches administrators.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Toggle
              checked={settings.incidentAlerts}
              onChange={(v) => patch('incidentAlerts', v)}
              label="Incident alerts"
              description="Email administrators on telephony or model provider failures."
            />
            <div className="rounded-md border border-line bg-canvas/60 p-3 text-[10.5px] leading-relaxed text-muted">
              Provider credentials (Sarvam, Razorpay, database) are configured with environment variables on the backend and
              are intentionally not editable here.
            </div>
            <div className="flex justify-end">
              <Button size="sm" onClick={save} leftIcon={<Save className="h-3 w-3" />}>Save changes</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
