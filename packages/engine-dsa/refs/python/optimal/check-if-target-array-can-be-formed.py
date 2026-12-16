from typing import List


def solve(arr1: List[int], arr2: List[int], updates: List[int]) -> bool:
    have = {}
    for u in updates:
        have[u] = have.get(u, 0) + 1
    for i in range(len(arr1)):
        if arr1[i] != arr2[i]:
            left = have.get(arr2[i], 0) - 1
            if left < 0:
                return False
            have[arr2[i]] = left
    last = updates[-1]
    return last in set(arr2)
