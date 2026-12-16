# Planted bug: the first matching route wins instead of the longest, so a more specific route is ignored.
"""sd-117 Sticky strangler-fig routing: the longest matching route prefix sets the rollout percent; a user's hash bucket decides new or legacy."""


def _fnv1a(s):
    # FNV-1a over UTF-16 code units, as JavaScript's charCodeAt sees the string.
    data = s.encode("utf-16-le")
    h = 0x811C9DC5
    for i in range(0, len(data), 2):
        h ^= data[i] | (data[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def _matches(path, prefix):
    return path.startswith(prefix) and (len(path) == len(prefix) or path[len(prefix)] in "/?")


def solve(input):
    routes = input["routes"]
    for r, pct in routes.items():
        if not 0 <= pct <= 100:
            raise ValueError(f"Rollout for {r} must be 0–100")
    out = []
    for req in input["requests"]:
        best = None
        for p in routes:
            if _matches(req["path"], p) and best is None:
                best = p
        pct = 0 if best is None else routes[best]
        bucket = _fnv1a(req["user"]) % 100
        out.append(f"{'new' if bucket < pct else 'legacy'} (bucket {bucket})")
    return out
