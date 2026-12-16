from typing import Any, List, Optional


def solve(arr1: List[int], arr2: List[int]) -> bool:
    used = [False] * len(arr2)
    for x in arr1:
        match = -1
        for j in range(len(arr2)):
            if not used[j] and arr2[j] == x:
                match = j
                break
        if match == -1:
            return False
        used[match] = True
    return True
