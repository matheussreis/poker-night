import Section from '@/components/Section';

import ChipDefaultsEditor from './ChipDefaultsEditor';
import DefaultBuyInField from './DefaultBuyInField';

export default function SettingsPage() {
  return (
    <Section
      id="settings-page"
      title="Settings"
      hint="Defaults for every new game"
    >
      <div className="flex flex-col gap-4">
        <DefaultBuyInField />
        <ChipDefaultsEditor />
      </div>
    </Section>
  );
}
