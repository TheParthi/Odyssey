from typing import List


def solve(arr1: List[int], arr2: List[int]) -> float:
    merged = []
    i = j = 0
    while i < len(arr1) or j < len(arr2):
        if j >= len(arr2) or (i < len(arr1) and arr1[i] <= arr2[j]):
            merged.append(arr1[i])
            i += 1
        else:
            merged.append(arr2[j])
            j += 1
    n = len(merged)
    if n % 2 == 1:
        return merged[(n - 1) // 2]
    return (merged[n // 2 - 1] + merged[n // 2]) / 2
