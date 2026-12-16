# Planted bug: a key is still remembered at exactly its expiry time (<= instead of <).
"""sd-022 Idempotency keys: replay a remembered response, refuse a reused key with a new body, forget after retention."""
import math


def solve(input):
    retention = input["retentionSeconds"]
    if not retention > 0:
        raise ValueError("retentionSeconds must be positive")
    store = {}
    processed = 0
    last = -math.inf
    out = []
    for r in input["requests"]:
        if r["at"] < last:
            raise ValueError("Requests must be in time order")
        last = r["at"]
        if r["key"].strip() == "":
            raise ValueError("Every request needs an idempotency key")
        seen = store.get(r["key"])
        if seen is not None and r["at"] <= seen["expiresAt"]:
            if seen["body"] != r["body"]:
                out.append({"result": "conflict"})
            else:
                out.append({"result": "replayed", "response": seen["response"]})
            continue
        processed += 1
        response = f"charge-{processed}"
        store[r["key"]] = {"body": r["body"], "response": response, "expiresAt": r["at"] + retention}
        out.append({"result": "processed", "response": response})
    return out
