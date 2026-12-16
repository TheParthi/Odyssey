from typing import List


def solve(weight: List[int]) -> int:
    n = len(weight)
    best = 0
    for mask in range(1 << n):
        total = 0
        count = 0
        for i in range(n):
            if (mask >> i) & 1:
                total += weight[i]
                count += 1
        if total <= 5000 and count > best:
            best = count
    return best
