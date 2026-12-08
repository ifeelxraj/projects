"""Named case-based workbook views. Only a successfully reproduced case reaches a view."""
from typing import NamedTuple
from .slot_finder_assignment_options import options
from .slot_finder_assignment_export import export
from .slot_finder_assignment_outage import outage
from .slot_finder_assignment_greedy import greedy
from .slot_finder_assignment_sheet import sheet
from .slot_finder_assignment_receipt import receipt
from .slot_finder_assignment_packet import packet
from .slot_finder_assignment_inspect import inspect
from .slot_finder_assignment_why import why


class Context(NamedTuple):
    case: dict
    chapter: object
    brief: dict
    venue: object
    when: object


VIEWS = {
    'inspect': (inspect, 'compare a packet with the locally reproduced case without extracting files', ('file',)),
    'packet': (packet, 'write a reproducible offline allocation packet to a new ZIP', ('file',)),
    'receipt': (receipt, 'emit a reproducible allocation receipt', ()),
    'sheet': (sheet, 'print an offline HTML assignment and shortage witness', ()),
    'greedy': (greedy, 'contrast first-fit with a maximum allocation and one actual improvement path', ()),
    'outage': (outage, 'replay the sitting with one room temporarily unavailable', ('room',)),
    'export': (export, 'write a local fictional brief and replay manifest into a new directory', ('directory',)),
    'options': (options, 'list each room and missing outcome possible in a maximum placement', ()),
    'why': (why, 'explain eligibility and selection for one session and room', ('session','room')),
}


def configure(sub):
    for name,(_,description,params) in VIEWS.items():
        p=sub.add_parser(name,help=description);p.add_argument('id')
        for param in params:p.add_argument(param)
