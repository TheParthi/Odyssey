# Planted bug: matched rules are reported 1-based.
"""sd-131 Ordered feature-flag rules: the first rule whose condition matches decides; a rollout rule that misses falls through."""


def _fnv1a(s):
    # FNV-1a over UTF-16 code units, as JavaScript's charCodeAt sees the string.
    data = s.encode("utf-16-le")
    h = 0x811C9DC5
    for i in range(0, len(data), 2):
        h ^= data[i] | (data[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h


def _decide(input, u):
    for i, r in enumerate(input["rules"]):
        when = r["when"]
        if when is not None:
            value = u["attrs"].get(when["attr"])
            if value is None or value not in when["in"]:
                continue
        if "serve" in r:
            return f"{r['serve']} (rule {i + 1})"
        if _fnv1a(f"{input['flag']}:{u['id']}") % 100 < r["rollout"]:
            return f"on (rule {i + 1})"
    return f"{input['fallback']} (default)"


def solve(input):
    for r in input["rules"]:
        if "rollout" in r and not 0 <= r["rollout"] <= 100:
            raise ValueError("Rollout must be 0–100")
    return [_decide(input, u) for u in input["users"]]
