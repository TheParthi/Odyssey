from typing import List


def solve(degrees: List[int]) -> bool:
    d = list(degrees)
    while d:
        d.sort(reverse=True)
        top = d.pop(0)
        if top > len(d) or (top > 0 and d[top - 1] == 0):
            return False
        for i in range(top):
            d[i] -= 1
    return True
