from typing import Any, List, Optional


def solve(arr: List[int], indices: List[int]) -> List[int]:
    n = len(arr)
    size = max(arr)
    bit = [0] * (size + 1)
    greater = [0] * n
    for i in range(n - 1, -1, -1):
        at_most = 0
        v = arr[i]
        while v > 0:
            at_most += bit[v]
            v -= v & -v
        greater[i] = (n - 1 - i) - at_most
        v = arr[i]
        while v <= size:
            bit[v] += 1
            v += v & -v
    return [greater[q] for q in indices]
