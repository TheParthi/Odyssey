from typing import List


def solve(arr: List[int]) -> float:
    n = len(arr)
    lo = (n - 1) >> 1
    hi = n >> 1
    a = 0
    b = 0
    for i in range(n):
        less = 0
        same = 0
        for j in range(n):
            if arr[j] < arr[i]:
                less += 1
            if arr[j] == arr[i]:
                same += 1
        if less <= lo < less + same:
            a = arr[i]
        if less <= hi < less + same:
            b = arr[i]
    return (a + b) / 2
