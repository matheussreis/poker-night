import Section from '@/components/Section';

import ChipDefaultsEditor from './ChipDefaultsEditor';

export default function SettingsPage() {
  return (
    <Section
      id="settings-page"
      title="Settings"
      hint="Default chip set for every new game"
    >
      <ChipDefaultsEditor />
    </Section>
  );
}
