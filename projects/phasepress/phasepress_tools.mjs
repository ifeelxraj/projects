import { starterDesk } from './phasepress_starters.mjs';
import { draftDesk } from './phasepress_draft.mjs';
import { keyDesk } from './phasepress_key_desk.mjs';
import { triggerDesk } from './phasepress_triggers.mjs';
import { layoutDesk } from './phasepress_layout.mjs';
import { proofDesk } from './phasepress_proof.mjs';
import { briefDesk } from './phasepress_brief.mjs';
import { exchangeDesk } from './phasepress_exchange.mjs';
import { sequenceDesk } from './phasepress_sequence.mjs';
import { transportDesk } from './phasepress_transport.mjs';
import { paperDesk } from './phasepress_papers.mjs';
import { copyDesk } from './phasepress_copy.mjs';
export function install(desk) {
  starterDesk(desk);
  draftDesk(desk);
  keyDesk(desk);
  triggerDesk(desk);
  layoutDesk(desk);
  proofDesk(desk);
  briefDesk(desk);
  exchangeDesk(desk);
  sequenceDesk(desk);
  transportDesk(desk);
  paperDesk(desk);
  copyDesk(desk);
}
