from typing import List


def solve(arr: List[int]) -> int:
    n = len(arr)
    count = 0
    for i in range(n):
        x = arr[i]
        for k in range(i + 1, n):
            x ^= arr[k]
            if x == 0:
                count += k - i
    return count
