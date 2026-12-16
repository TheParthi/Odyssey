from typing import Any, List, Optional


def solve(threats: List[List[int]]) -> List[List[int]]:
    lst = list(threats)
    for i in range(len(lst)):
        best = i
        for j in range(i + 1, len(lst)):
            sj = 2 * lst[j][1] + lst[j][2]
            sb = 2 * lst[best][1] + lst[best][2]
            if sj > sb or (sj == sb and lst[j][0] < lst[best][0]):
                best = j
        lst[i], lst[best] = lst[best], lst[i]
    return lst
