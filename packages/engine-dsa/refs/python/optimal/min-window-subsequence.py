from typing import Any, List, Optional


def solve(s1: str, s2: str) -> str:
    best = ""
    i, n, m = 0, len(s1), len(s2)
    while i < n:
        p = 0
        while i < n and p < m:
            if s1[i] == s2[p]:
                p += 1
            i += 1
        if p < m:
            break
        end = start = i - 1
        p = m - 1
        while p >= 0:
            if s1[start] == s2[p]:
                p -= 1
            start -= 1
        start += 1
        if best == "" or end - start + 1 < len(best):
            best = s1[start:end + 1]
        i = start + 1
    return best