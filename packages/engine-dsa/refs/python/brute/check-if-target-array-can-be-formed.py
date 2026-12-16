from typing import List


def solve(arr1: List[int], arr2: List[int], updates: List[int]) -> bool:
    cur = arr1[:]

    def try_from(j):
        if j == len(updates):
            return all(x == arr2[i] for i, x in enumerate(cur))
        for c in range(len(cur)):
            old = cur[c]
            cur[c] = updates[j]
            ok = try_from(j + 1)
            cur[c] = old
            if ok:
                return True
        return False

    return try_from(0)
