import { NOT_AVAILABLE } from '../../../shared/domain/format.ts';
import type { VolumeInfo } from '../../../shared/domain/types.ts';
import { KeyValueList } from '../../ui/index.ts';
import { DrawerSection } from './DrawerSection.tsx';
import { VolumeDetailsSection } from './VolumeDetailsSection.tsx';

export function VolumeDetailsContent({ volume }: { volume: VolumeInfo }) {
  // Notes have no ID and a title may repeat, so the content identifies a note.
  const notes = volume.eligibilityNotes.map(({ title, detail }) => ({
    id: JSON.stringify([title, detail]),
    key: title,
    value: detail,
  }));
  return (
    <>
      <VolumeDetailsSection volume={volume} />
      <DrawerSection title="Eligibility notes">
        {notes.length > 0 ? <KeyValueList items={notes} /> : <p>{NOT_AVAILABLE}</p>}
      </DrawerSection>
      <DrawerSection title="Volume tags" count={volume.tags.length}>
        {volume.tags.length > 0 ? <KeyValueList items={volume.tags} /> : <p>{NOT_AVAILABLE}</p>}
      </DrawerSection>
    </>
  );
}
