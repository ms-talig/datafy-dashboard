// FR-51, FR-66
import { describe, expect, it } from 'vitest';
import { testVolumes } from '../test-fixtures/volumes.ts';
import { createRepository } from './repository.ts';
import { generateScaleVolumes } from './scale.ts';

const source = testVolumes();
const scale = generateScaleVolumes(source);

describe('Scale dataset', () => {
  it('has 5,000 volumes with unique index-based IDs', () => {
    expect(scale).toHaveLength(5000);
    expect(new Set(scale.map(({ id }) => id)).size).toBe(5000);
    expect(scale[0].id).toBe('vol-scale-00001');
    expect(scale[4999].id).toBe('vol-scale-05000');
  });

  it('cycles through the source in order and changes only id, name and Name tag', () => {
    expect(scale[12]).toEqual({
      ...source[0],
      id: 'vol-scale-00013',
      name: `${source[0].name}-00013`,
      tags: [{ key: 'Name', value: `${source[0].name}-00013` }],
    });
  });

  it('keeps a null name without adding a Name tag', () => {
    expect(scale[11].name).toBeNull();
    expect(scale[11].tags).toEqual([]);
  });

  it('is deterministic and leaves the source unchanged', () => {
    expect(generateScaleVolumes(source)).toEqual(scale);
    expect(source).toEqual(testVolumes());
  });

  it('shares no object between volumes or with the source', () => {
    const [first, repeat] = [scale[0], scale[12]];

    expect(first.tags).not.toBe(source[0].tags);
    expect(first.tags[0]).not.toBe(repeat.tags[0]);
    expect(first.eligibilityNotes[0]).not.toBe(repeat.eligibilityNotes[0]);
    expect(first.utilizationHistory[0]).not.toBe(repeat.utilizationHistory[0]);
  });

  it('is served as the scale dataset, separate from the default one', () => {
    const repository = createRepository(source);
    const store = repository.get('scale');

    expect(store.volumes.size).toBe(5000);
    expect([...store.volumes.keys()].slice(0, 2)).toEqual(['vol-scale-00001', 'vol-scale-00002']);
    expect(store.referenceTime).toBe(repository.get('default').referenceTime);

    store.volumes.get('vol-scale-00001')!.tags[0].value = 'changed';
    expect([...repository.get('default').volumes.values()]).toEqual(testVolumes());
  });
});
