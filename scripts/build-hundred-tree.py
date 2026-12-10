#!/usr/bin/env python3
"""build-hundred-tree.py — the public counts behind demo 5 of « One Question per Hundred » (lockilabs/locki-io#17).

Reads the LOCAL lab copy of the census (lab/tree-data.lab.json, untracked: it carries commit dates)
and writes src/hundred/tree.json: counts only. No name, no date, no commit message leaves the lab.
What is kept: the number of trunk rings (root-law commits), and per bough (a project, in the order
its first helper was born) the commit count of each helper, oldest first. Order is kept; dates are not.

Usage: python3 scripts/build-hundred-tree.py        (from the repository root)
"""
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
lab = json.loads((root / "lab" / "tree-data.lab.json").read_text())

helpers = [l for b in lab["branches"] for l in b["leaves"]] + list(lab["trunk"]["leaves"])
projects = sorted({h["p"] for h in helpers})
boughs = []
for p in projects:
    hs = sorted((h for h in helpers if h["p"] == p), key=lambda h: h["born"])
    boughs.append([len(h["days"]) for h in hs])

out = {
    "about": "Counts only, derived from the realm's census: trunk rings, and per bough the commit count of each helper. No names, no dates.",
    "rings": len(lab["trunk"]["days"]),
    "boughs": boughs,
}
(root / "src" / "hundred" / "tree.json").write_text(json.dumps(out, ensure_ascii=False) + "\n")
print(f"WROTE src/hundred/tree.json rings={out['rings']} boughs={len(boughs)} leaves={sum(len(b) for b in boughs)} commits={sum(map(sum, boughs))}")
