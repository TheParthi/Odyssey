def solve(s: str) -> int:
    n = len(s)
    best = 0
    for mask in range(1 << (n - 1)):
        seen = {s[0]}
        pieces = 1
        ok = True
        for i in range(1, n):
            if (mask >> (i - 1)) & 1 == 0:
                continue
            if s[i] in seen:
                ok = False
                break
            seen.add(s[i])
            pieces += 1
        if ok and pieces > best:
            best = pieces
    return best
