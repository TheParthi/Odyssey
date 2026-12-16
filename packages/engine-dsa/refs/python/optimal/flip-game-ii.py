def solve(s: str) -> bool:
    runs = [len(p) for p in s.split('-')]
    top = max(runs)
    g = [0] * (top + 1)
    for length in range(2, top + 1):
        seen = set(g[a] ^ g[length - 2 - a] for a in range(length - 1))
        m = 0
        while m in seen:
            m += 1
        g[length] = m
    total = 0
    for r in runs:
        total ^= g[r]
    return total != 0
