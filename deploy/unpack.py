"""Extract only regular application files into a fresh, private build directory."""

import os
import shutil
import sys
import tarfile
from pathlib import Path

root = Path(sys.argv[1])
os.umask(0o022)  # Files copied into images must be readable by the node user.
allowed = {"frontend", "backend", "telegram-mini-app"}
remaining = 256 * 1024 * 1024
with tarfile.open(root / "release.tgz", "r|gz") as archive:
    for index, member in enumerate(archive):
        path = Path(member.name)
        if (index >= 10000 or not path.parts or path.parts[0] not in allowed
                or ".." in path.parts or member.size < 0 or member.size > remaining):
            raise ValueError("Invalid archive entry or release too large")
        remaining -= member.size
        target = root / path
        if member.isdir():
            target.mkdir(parents=True, exist_ok=True)
        elif member.isfile():
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.extractfile(member) as source, target.open("xb") as dest:
                shutil.copyfileobj(source, dest)
        else:
            raise ValueError("Links and special files are not allowed")
