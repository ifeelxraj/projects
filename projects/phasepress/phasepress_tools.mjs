import { paperDesk } from './phasepress_papers.mjs';
import { copyDesk } from './phasepress_copy.mjs';
export function install(desk) {
  paperDesk(desk);
  copyDesk(desk);
}
