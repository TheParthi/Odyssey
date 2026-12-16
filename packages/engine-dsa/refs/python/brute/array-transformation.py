from typing import Any, List, Optional


def solve(arr: List[int]) -> List[int]:
    cur = list(arr)
    while True:
        nxt = list(cur)
        for i in range(1, len(cur) - 1):
            if cur[i] < cur[i - 1] and cur[i] < cur[i + 1]:
                nxt[i] += 1
            elif cur[i] > cur[i - 1] and cur[i] > cur[i + 1]:
                nxt[i] -= 1
        if nxt == cur:
            return cur
        cur = nxt
