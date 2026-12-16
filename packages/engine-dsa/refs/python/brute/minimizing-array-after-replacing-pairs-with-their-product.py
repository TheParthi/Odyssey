from typing import List


def solve(nums: List[int], k: int) -> int:
    def shrink(arr):
        best = len(arr)
        for i in range(len(arr) - 1):
            if arr[i] * arr[i + 1] <= k:
                nxt = arr[:i] + [arr[i] * arr[i + 1]] + arr[i + 2:]
                best = min(best, shrink(nxt))
        return best

    return shrink(list(nums))
