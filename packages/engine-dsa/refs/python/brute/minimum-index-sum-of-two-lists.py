from typing import Any, List, Optional

def solve(list1: List[str], list2: List[str]) -> List[str]:
    best = float("inf")
    res = []
    for i in range(len(list1)):
        for j in range(len(list2)):
            if list1[i] != list2[j]:
                continue
            if i + j < best:
                best = i + j
                res = [list1[i]]
            elif i + j == best:
                res.append(list1[i])
    return res
