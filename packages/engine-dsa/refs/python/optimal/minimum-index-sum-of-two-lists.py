from typing import Any, List, Optional

def solve(list1: List[str], list2: List[str]) -> List[str]:
    pos = {}
    for i, s in enumerate(list1):
        pos[s] = i
    best = float('inf')
    res = []
    j = 0
    while j < len(list2) and j <= best:
        if list2[j] in pos:
            total = pos[list2[j]] + j
            if total < best:
                best = total
                res = [list2[j]]
            elif total == best:
                res.append(list2[j])
        j += 1
    return res
