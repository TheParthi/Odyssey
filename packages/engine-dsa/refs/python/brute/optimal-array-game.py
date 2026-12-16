from typing import Any, List, Optional

def solve(arr: List[int]) -> int:
    def diff(i, j):
        if i == j:
            return arr[i]
        left = arr[i] - diff(i + 1, j)
        right = arr[j] - diff(i, j - 1)
        return max(left, right)

    return diff(0, len(arr) - 1)
