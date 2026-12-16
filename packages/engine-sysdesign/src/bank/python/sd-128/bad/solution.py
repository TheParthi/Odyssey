# Planted bug: the bucket hashes only the user, so every flag shares the same users.
"""sd-128 Sticky feature-flag buckets: hash flag:user to a bucket 0–99; raising the rollout only adds users, never removes them."""


def _fnv1a(s):
    # FNV-1a over UTF-16 code units, as JavaScript's charCodeAt sees the string.
    data = s.encode("utf-16-le")
    h = 0x811C9DC5
    for i in range(0, len(data), 2):
        h ^= data[i] | (data[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def solve(input):
    before, after = input["rolloutBefore"], input["rolloutAfter"]
    for p in (before, after):
        if not 0 <= p <= 100:
            raise ValueError("rollout must be a percentage 0 … 100")
    buckets = [{"user": u, "bucket": _fnv1a(u) % 100} for u in input["users"]]
    on_before = [b["user"] for b in buckets if b["bucket"] < before]
    on_after = [b["user"] for b in buckets if b["bucket"] < after]
    turned_off = [u for u in on_before if u not in on_after]
    return {"buckets": buckets, "onBefore": on_before, "onAfter": on_after, "turnedOff": turned_off}
