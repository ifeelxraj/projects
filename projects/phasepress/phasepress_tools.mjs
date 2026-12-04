import { exchangeDesk } from './phasepress_exchange.mjs';
import { sequenceDesk } from './phasepress_sequence.mjs';
import { transportDesk } from './phasepress_transport.mjs';
import { paperDesk } from './phasepress_papers.mjs';
import { copyDesk } from './phasepress_copy.mjs';
export function install(desk) {
  exchangeDesk(desk);
  sequenceDesk(desk);
  transportDesk(desk);
  paperDesk(desk);
  copyDesk(desk);
}
