def solve(s: str) -> int:
    first = {}
    last = {}
    for i, ch in enumerate(s):
        first.setdefault(ch, i)
        last[ch] = i
    n = len(s)
    best = -1
    for i in range(n):
        if first[s[i]] != i:
            continue
        mx = last[s[i]]
        for j in range(i, n):
            if first[s[j]] < i:
                break
            mx = max(mx, last[s[j]])
            if mx == j and j - i + 1 < n:
                best = max(best, j - i + 1)
    return best
