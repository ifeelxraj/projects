"""Create one clean, inspectable case packet. The archive contains no runtime or live records."""

from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

from .csv_cleaner_compare_exports import export_files
from .csv_cleaner_compare_receipt import receipt
from .csv_cleaner_compare_sheet import sheet


def packet(case,pair,result):
    files=export_files(case,pair,result)
    files['comparison.html']=sheet(case,pair,result).encode('utf-8')
    files['receipt.json']=(json.dumps(receipt(case,pair,result),indent=2,ensure_ascii=False)+'\n').encode()
    files['READ-ME.txt']=(f"CSV CLEANER / {case['id']}\n\nOpen comparison.html locally to read or print the checked fictional case.\n"
        "before.csv and after.csv are the source exports. Their delimiters may differ: see manifest.json.\n"
        "The arguments array is data for a known csv-cleaner launcher, not a shell script.\n"
        "To reproduce the receipt, use the matching project checkout: python3 -m csvclean.csv_cleaner_compare_lab verify PATH/receipt.json\n"
        "All source records are fictional. Checksums verify the contents, not the identity of the sender.\n").encode()
    files['SHA256SUMS.txt']=''.join(sha256(files[n]).hexdigest()+'  '+n+'\n' for n in sorted(files)).encode()
    out=BytesIO()
    with ZipFile(out,'w') as z:
        for name in sorted(files):
            info=ZipInfo(name)  # ZIP epoch, not a claim about source or commit time.
            info.create_system=3;info.external_attr=0o100644<<16
            z.writestr(info,files[name],compress_type=ZIP_DEFLATED,compresslevel=9)
    return out.getvalue()


def publish_packet(target,content):
    """Publish complete bytes only. A failed write or name collision leaves the target alone."""
    path = Path(target)
    temp = None
    try:
        with NamedTemporaryFile(dir=path.parent, prefix='.csv-case-', delete=False) as f:
            temp = Path(f.name)
            f.write(content)
        os.link(temp, path)
    finally:
        if temp is not None:
            temp.unlink()
