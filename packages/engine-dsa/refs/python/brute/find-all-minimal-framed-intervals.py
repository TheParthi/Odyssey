from typing import List


def solve(seq: List[int]) -> List[List[int]]:
    n = len(seq)
    framed = []
    for L in range(n):
        lo = hi = seq[L]
        for R in range(L + 1, n):
            lo = min(lo, seq[R])
            hi = max(hi, seq[R])
            if lo == seq[L] and hi == seq[R] and hi - lo == R - L:
                framed.append((L, R))
    result = []
    for L, R in framed:
        minimal = True
        for a, b in framed:
            if L <= a and b <= R and b - a < R - L:
                minimal = False
        if minimal:
            result.append([L + 1, R + 1])
    return result
