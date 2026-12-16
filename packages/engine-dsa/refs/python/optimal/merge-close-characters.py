def solve(s: str, k: int) -> str:
    out = []
    last = {}
    for c in s:
        if c in last and len(out) - last[c] <= k:
            continue
        last[c] = len(out)
        out.append(c)
    return ''.join(out)
