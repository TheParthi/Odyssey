from typing import Any, List, Optional

def solve(s1: str, s2: str) -> bool:
    m = len(s1)
    need = {}
    for c in s1:
        need[c] = need.get(c, 0) + 1
    missing = m
    for r in range(len(s2)):
        ch = s2[r]
        if need.get(ch, 0) > 0:
            missing -= 1
        need[ch] = need.get(ch, 0) - 1
        if r >= m:
            gone = s2[r - m]
            need[gone] += 1
            if need[gone] > 0:
                missing += 1
        if missing == 0:
            return True
    return False
