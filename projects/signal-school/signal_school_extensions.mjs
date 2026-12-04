import { folioDesk } from './signal_school_folio.mjs';
import { reportDesk } from './signal_school_report.mjs';
import { transferDesk } from './signal_school_transfer.mjs';
import { coverageDesk } from './signal_school_coverage.mjs';
import { claudeDesk } from './signal_school_claude.mjs';
import { receiptDesk } from './signal_school_receipt.mjs';
import { journalDesk } from './signal_school_journal.mjs';
import { practiceDesk } from './signal_school_practice.mjs';
import { counterDesk } from './signal_school_counter.mjs';
import { repairDesk } from './signal_school_repair.mjs';
import { benchDesk } from './signal_school_bench.mjs';
import { finderDesk } from './signal_school_finder.mjs';
import { addressDesk } from './signal_school_address.mjs';
export function install(desk) {
  folioDesk(desk);
  reportDesk(desk);
  transferDesk(desk);
  coverageDesk(desk);
  claudeDesk(desk);
  receiptDesk(desk);
  journalDesk(desk);
  practiceDesk(desk);
  counterDesk(desk);
  repairDesk(desk);
  benchDesk(desk);
  finderDesk(desk);
  addressDesk(desk);
}
