"""Refresh the generated fallback from a clean local course checkout."""

import json
from pathlib import Path
import subprocess
import sys

root = Path(sys.argv[1]).resolve()
if subprocess.check_output(["git", "status", "--porcelain"], cwd=root, text=True).strip():
    raise SystemExit("Commit course changes before generating a versioned fallback.")
files = [
    "README.md", "COURSE.md", "LAB.md", "CAPSTONE.md", "REFERENCES.md",
    "PROGRESS.md", "labs/01-dc-circuits.md", "solutions/01-dc-circuits.md",
]
data = {
    "revision": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip(),
    "documents": {name: (root / name).read_text() for name in files},
}
Path(__file__).with_name("content.json").write_text(json.dumps(data, ensure_ascii=False) + "\n")
