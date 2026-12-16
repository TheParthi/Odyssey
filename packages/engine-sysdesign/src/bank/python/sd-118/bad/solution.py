# Planted bug: rejected rows are reported 1-based instead of by their 0-based index.
"""sd-118 Small ETL: trim, validate amounts as plain decimals, convert to cents, de-duplicate ids (first or last wins), load sorted."""
import math
import re

PLAIN_DECIMAL = re.compile(r"[0-9]+(\.[0-9]{1,2})?")


def solve(input):
    keep = input["keep"]
    if keep not in ("first", "last"):
        raise ValueError('keep must be "first" or "last"')
    rejected = []
    by_id = {}
    for i, r in enumerate(input["rows"], start=1):
        rid = r["id"].strip()
        if rid == "":
            rejected.append({"row": i, "reason": "missing id"})
            continue
        amount = r["amount"].strip()
        if not PLAIN_DECIMAL.fullmatch(amount):
            rejected.append({"row": i, "reason": "bad amount"})
            continue
        clean = {"id": rid, "name": r["name"].strip(), "cents": math.floor(float(amount) * 100 + 0.5)}
        if keep == "last" or rid not in by_id:
            by_id[rid] = clean
    return {"loaded": sorted(by_id.values(), key=lambda x: x["id"]), "rejected": rejected}
