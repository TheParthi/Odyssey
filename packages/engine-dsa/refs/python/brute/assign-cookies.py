from typing import List


def solve(greed: List[int], cookies: List[int]) -> int:
    used = [False] * len(cookies)
    fed = 0
    for need in sorted(greed):
        pick = -1
        for k in range(len(cookies)):
            if not used[k] and cookies[k] >= need and (pick == -1 or cookies[k] < cookies[pick]):
                pick = k
        if pick != -1:
            used[pick] = True
            fed += 1
    return fed
