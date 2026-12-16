from typing import List


def solve(flowers: List[int]) -> int:
    best = None
    n = len(flowers)
    for i in range(n):
        for j in range(i + 1, n):
            if flowers[i] == flowers[j]:
                total = flowers[i] + flowers[j]
                for m in range(i + 1, j):
                    total += max(flowers[m], 0)
                if best is None or total > best:
                    best = total
    return best
