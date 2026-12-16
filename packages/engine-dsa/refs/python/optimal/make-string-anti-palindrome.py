def solve(s: str) -> str:
    cs = sorted(s)
    n = len(cs)
    m = n // 2
    i = j = m
    if cs[m] == cs[m - 1]:
        while i < n and cs[i] == cs[i - 1]:
            i += 1
        while j < n and cs[j] == cs[n - 1 - j]:
            if i >= n:
                return '-1'
            cs[i], cs[j] = cs[j], cs[i]
            i += 1
            j += 1
    return ''.join(cs)
