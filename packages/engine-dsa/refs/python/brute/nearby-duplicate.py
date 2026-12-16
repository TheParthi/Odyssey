from typing import List


def solve(arr: List[int], k: int) -> bool:
    n = len(arr)
    for i in range(n):
        for j in range(i + 1, n):
            if arr[i] == arr[j] and j - i <= k:
                return True
    return False
