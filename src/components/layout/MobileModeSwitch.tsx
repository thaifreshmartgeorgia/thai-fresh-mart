import { useStore } from '@nanostores/react';
import { Segmented } from '@/components/ui/Segmented';
import { useT } from '@/i18n/use-t';
import { $siteMode, type SiteMode } from '@/stores/preferences';

/** THAI FRESH / THAI MARKET switch shown under the header on small screens. */
export default function MobileModeSwitch() {
  const { t } = useT();
  const mode = useStore($siteMode);
  return (
    <Segmented<SiteMode>
      id="mode-mobile"
      label="Shop"
      value={mode}
      onChange={(m) => $siteMode.set(m)}
      className="w-full"
      options={[
        { value: 'fresh', label: <>🥬 {t('modeFresh')}</> },
        { value: 'market', label: <>🛍️ {t('modeMarket')}</> },
      ]}
    />
  );
}
