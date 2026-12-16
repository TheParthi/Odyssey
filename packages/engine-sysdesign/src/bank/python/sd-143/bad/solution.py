# Planted bug: deny-listed keys are matched case-sensitively, so "Authorization" slips through.
"""sd-143 Redact log fields: deny-listed keys (any case) become [REDACTED]; e-mail addresses and card numbers in strings are masked."""
import re

EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
CARD = re.compile(r"[0-9]{13,19}")


def solve(input):
    record = input["record"]
    if not isinstance(record, dict):
        raise ValueError("A log record must be an object")
    deny = {k.lower() for k in input["denyKeys"]}
    redactions = 0

    def walk(v):
        nonlocal redactions
        if isinstance(v, list):
            return [walk(x) for x in v]
        if isinstance(v, dict):
            out = {}
            for k, x in v.items():
                if k in deny:
                    out[k] = "[REDACTED]"
                    redactions += 1
                else:
                    out[k] = walk(x)
            return out
        if not isinstance(v, str):
            return v
        if EMAIL.fullmatch(v):
            redactions += 1
            return "***@" + v.split("@")[1]
        if CARD.fullmatch(v):
            redactions += 1
            return "*" * (len(v) - 4) + v[-4:]
        return v

    cleaned = walk(record)
    return {"record": cleaned, "redactions": redactions}
