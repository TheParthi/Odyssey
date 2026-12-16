from typing import Any, List, Optional

def solve(s1: str, s2: str) -> bool:
    m = len(s1)
    need = {}
    for c in s1:
        need[c] = need.get(c, 0) + 1
    for i in range(len(s2) - m + 1):
        rest = dict(need)
        ok = True
        j = i
        while j < i + m and ok:
            rest[s2[j]] = rest.get(s2[j], 0) - 1
            ok = rest[s2[j]] >= 0
            j += 1
        if ok:
            return True
    return False
