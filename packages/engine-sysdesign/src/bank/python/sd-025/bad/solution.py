# Planted bug: keys already loaded in an earlier tick are fetched again even with the cache on.
"""sd-025 DataLoader batching: per tick, dedupe keys, skip cached ones, split into batches of maxBatchSize."""


def solve(input):
    size = input["maxBatchSize"]
    if isinstance(size, bool) or size != int(size) or size < 1:
        raise ValueError("maxBatchSize must be a whole number ≥ 1")
    size = int(size)
    cache = input["cache"]
    known = set()
    batches = []
    requested = 0
    for tick in input["ticks"]:
        requested += len(tick)
        pending = []
        for key in tick:
            if key not in pending:
                pending.append(key)
        for i in range(0, len(pending), size):
            batches.append(pending[i:i + size])
        if cache:
            known.update(pending)
    return {"batches": batches, "requested": requested}
