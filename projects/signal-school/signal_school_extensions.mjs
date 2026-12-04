import { finderDesk } from './signal_school_finder.mjs';
import { addressDesk } from './signal_school_address.mjs';
export function install(desk) {
  finderDesk(desk);
  addressDesk(desk);
}
