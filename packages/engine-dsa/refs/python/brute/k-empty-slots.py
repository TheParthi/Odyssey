from typing import List


def solve(flowers: List[int], k: int) -> int:
    n = len(flowers)
    on = [False] * (n + 2)
    for day in range(1, n + 1):
        x = flowers[day - 1]
        on[x] = True
        for y in (x - k - 1, x + k + 1):
            if 1 <= y <= n and on[y]:
                clear = True
                for j in range(min(x, y) + 1, max(x, y)):
                    if on[j]:
                        clear = False
                if clear:
                    return day
    return -1
