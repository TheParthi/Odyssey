from typing import List


def solve(boxes: List[int], warehouse: List[int]) -> int:
    n = len(warehouse)
    left = [0] * n
    right = [0] * n
    left[0] = warehouse[0]
    for i in range(1, n):
        left[i] = min(left[i - 1], warehouse[i])
    right[n - 1] = warehouse[n - 1]
    for i in range(n - 2, -1, -1):
        right[i] = min(right[i + 1], warehouse[i])
    reach = sorted(max(left[i], right[i]) for i in range(n))
    small = sorted(boxes)
    b = 0
    for r in reach:
        if b >= len(small):
            break
        if small[b] <= r:
            b += 1
    return b
