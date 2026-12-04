import { counterDesk } from './signal_school_counter.mjs';
import { repairDesk } from './signal_school_repair.mjs';
import { benchDesk } from './signal_school_bench.mjs';
import { finderDesk } from './signal_school_finder.mjs';
import { addressDesk } from './signal_school_address.mjs';
export function install(desk) {
  counterDesk(desk);
  repairDesk(desk);
  benchDesk(desk);
  finderDesk(desk);
  addressDesk(desk);
}
