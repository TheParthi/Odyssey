from typing import List


def solve(arr: List[int]) -> List[int]:
    h = len(arr) // 2
    return sorted(arr[:h]) + sorted(arr[h:], reverse=True)
