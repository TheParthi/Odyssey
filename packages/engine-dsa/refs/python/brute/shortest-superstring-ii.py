def solve(s1: str, s2: str) -> str:
    if s2 in s1:
        return s1
    if s1 in s2:
        return s2
    best = ''
    for a, b in ((s1, s2), (s2, s1)):
        for t in range(min(len(a), len(b))):
            if a.endswith(b[:t]):
                cand = a + b[t:]
                if best == '' or len(cand) < len(best) or (len(cand) == len(best) and cand < best):
                    best = cand
    return best
