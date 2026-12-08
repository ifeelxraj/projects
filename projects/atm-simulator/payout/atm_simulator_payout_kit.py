"""Build an inspectable evidence kit for a fictional payout; no executables, remote resources or account inputs."""

from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from .atm_simulator_payout_compare import compare
from .atm_simulator_payout_near import neighbors
from .atm_simulator_payout_receipt import receipt
from .atm_simulator_payout_sheet import sheet


def json_bytes(obj):
    return (json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode('utf-8')


def kit(case,spec):
    files={'payout.html':sheet(case,spec).encode('utf-8'),'case.json':json_bytes(case),
           'policies.json':json_bytes(compare(case)),'neighbors.json':json_bytes(neighbors(case)),
           'receipt.json':json_bytes(receipt(case)),
           'READ-ME.txt':(f"CASH DRAWER / {case['id']}\n\nOpen payout.html locally to read or print. No script or account is needed.\n"
               "policies.json holds four competing objectives on the same stock. neighbors.json holds independent quotes, not partial payments.\n"
               "receipt.json lists the arguments and exit status for the known atm-simulator-payout launcher. These are data, not a shell script.\n"
               "With the matching project checkout, run: python3 -m payout.atm_simulator_payout_lab verify PATH/receipt.json\n"
               "All values are fictional. No note is reserved and no account is debited.\n").encode()}
    files['SHA256SUMS.txt']=''.join(sha256(data).hexdigest()+'  '+name+'\n' for name,data in sorted(files.items())).encode()
    buf=BytesIO()
    with ZipFile(buf,'w') as z:
        for name,data in sorted(files.items()):
            meta=ZipInfo(name);meta.create_system=3;meta.external_attr=0o100644<<16
            z.writestr(meta,data,compress_type=ZIP_DEFLATED,compresslevel=9)
    return buf.getvalue()


def publish(path,content):
    """Link complete bytes at a new name. A collision must not damage the old file."""
    path=Path(path);temp=None
    try:
        with NamedTemporaryFile(dir=path.parent,prefix='.payout-',delete=False) as f:
            temp=Path(f.name);f.write(content)
        os.link(temp,path)
    finally:
        if temp is not None:temp.unlink()
