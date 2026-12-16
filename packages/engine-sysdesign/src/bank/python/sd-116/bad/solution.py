# Planted bug: a lost ack is treated like a success, so the checkpoint advances past an unacknowledged batch.
"""sd-116 Log-shipping sidecar: advance the checkpoint only on an acknowledged batch; a lost ack means the batch is resent (at-least-once)."""


def _is_whole(v):
    return not isinstance(v, bool) and (isinstance(v, int) or (isinstance(v, float) and v.is_integer()))


def solve(input):
    batch, lines, outcomes = input["batch"], input["lines"], input["outcomes"]
    if not _is_whole(batch) or batch < 1:
        raise ValueError("Batch size must be a positive integer")
    batch, lines = int(batch), int(lines)
    checkpoint = delivered = duplicates = 0
    seen = set()
    log = []
    attempt = 0
    while checkpoint < lines:
        lo, hi = checkpoint + 1, min(lines, checkpoint + batch)
        outcome = outcomes[attempt] if attempt < len(outcomes) else "ok"
        if outcome != "fail":
            for i in range(lo, hi + 1):
                delivered += 1
                if i in seen:
                    duplicates += 1
                seen.add(i)
        if outcome != "fail":
            checkpoint = hi
        log.append(f"{lo}-{hi} {outcome}")
        attempt += 1
    return {"log": log, "delivered": delivered, "duplicates": duplicates, "checkpoint": checkpoint}
