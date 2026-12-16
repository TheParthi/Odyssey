from typing import Any, List, Optional


def solve(phrases: List[str]) -> List[str]:
    found = set()
    n = len(phrases)
    for i in range(n):
        for j in range(n):
            a = phrases[i].split(' ')
            b = phrases[j].split(' ')
            if i != j and a[-1] == b[0]:
                found.add(' '.join(a + b[1:]))
    return sorted(found)
