import type { Eligibility } from '../../../../shared/domain/types.ts';
import type { BadgeTone } from '../../../contracts/ui.ts';
import { Badge } from '../../../ui/index.ts';

const TONES: Record<Eligibility, BadgeTone> = {
  Supported: 'success',
  'Pending Setup': 'warning',
  Unsupported: 'neutral',
};

/** Text and color together (NFR-11). */
export function EligibilityBadge({ eligibility }: { eligibility: Eligibility }) {
  return <Badge tone={TONES[eligibility]}>{eligibility}</Badge>;
}
