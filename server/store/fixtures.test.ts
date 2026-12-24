// FR-49, NFR-15. Uses synthetic files only.
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { testVolumes } from '../test-fixtures/volumes.ts';
import { FixtureError, loadFixtures, parseVolumes } from './fixtures.ts';

let directory: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'volume-fixtures-'));
});
afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

async function fixtureFile(name: string, content: string): Promise<string> {
  const path = join(directory, name);
  await writeFile(path, content);
  return path;
}

describe('loadFixtures', () => {
  it('loads a valid file unchanged', async () => {
    const path = await fixtureFile('valid.json', JSON.stringify(testVolumes()));

    await expect(loadFixtures(path)).resolves.toEqual(testVolumes());
  });

  it('names a missing file', async () => {
    const path = join(directory, 'absent.json');

    await expect(loadFixtures(path)).rejects.toThrow(FixtureError);
    await expect(loadFixtures(path)).rejects.toThrow(path);
  });

  it('rejects malformed JSON', async () => {
    const path = await fixtureFile('broken.json', '[{');

    await expect(loadFixtures(path)).rejects.toThrow(/Cannot load the volume fixture/);
  });
});

describe('parseVolumes', () => {
  it.each([
    ['not an array', {}],
    ['an empty array', []],
  ])('rejects %s', (_, data) => {
    expect(() => parseVolumes(data)).toThrow(/non-empty array/);
  });

  it.each([
    ['a missing field', { region: undefined }, /"region"/],
    ['a wrong type', { iops: '3000' }, /"iops"/],
    ['an unknown enum value', { eligibility: 'Other' }, /"eligibility"/],
    ['a malformed date', { lastAttached: 'yesterday' }, /"lastAttached"/],
    ['a malformed tag', { tags: [{ key: 'Name' }] }, /"tags"/],
    ['a malformed sample', { utilizationHistory: [{ at: 'x' }] }, /"utilizationHistory"/],
    ['a note on an unreviewed volume', { reviewNote: 'x' }, /review fields/],
    ['a reviewed volume without a note', { reviewed: true }, /review fields/],
    [
      'an untrimmed note',
      { reviewed: true, reviewNote: ' x ', reviewedBy: 'a', reviewedAt: '2030-01-01T00:00:00Z' },
      /review fields/,
    ],
    [
      'samples out of order',
      {
        utilizationHistory: [
          { at: '2030-01-01T01:00:00Z', utilizationPct: 1, usedGiB: 1 },
          { at: '2030-01-01T00:00:00Z', utilizationPct: 1, usedGiB: 1 },
        ],
      },
      /ascending/,
    ],
  ])('rejects %s and names the volume', (_, change, message) => {
    const volumes: unknown[] = testVolumes();
    volumes[2] = { ...testVolumes()[2], ...change };

    expect(() => parseVolumes(volumes)).toThrow(message);
    expect(() => parseVolumes(volumes)).toThrow(/index 2/);
  });

  it('rejects an entry that is not an object', () => {
    expect(() => parseVolumes([null])).toThrow(/not an object/);
  });

  it('rejects a duplicate id', () => {
    const [first] = testVolumes();

    expect(() => parseVolumes([first, first])).toThrow(/duplicate id/);
  });
});
