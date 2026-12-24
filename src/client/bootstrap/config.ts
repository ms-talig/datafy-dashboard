// Reads the demo parameters of the page URL once, at start-up (IF-1).
import type { RequestContext, Scenario } from '../../../shared/api/contracts.ts';
import type { Dataset } from '../../../shared/domain/types.ts';

export function readConfig(url: URL): RequestContext {
  const params = url.searchParams;
  return {
    // Asserted, not validated: the server rejects unknown values (IF-1, IF-2).
    dataset: (params.get('dataset') ?? 'default') as Dataset,
    scenario: (params.get('scenario') ?? 'normal') as Scenario,
  };
}
