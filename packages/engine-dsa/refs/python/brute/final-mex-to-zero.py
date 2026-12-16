from typing import List


def search(arr, left):
    if left == 1:
        return None if 0 in arr else [[1, len(arr)]]
    for l in range(1, len(arr)):
        for r in range(l + 1, len(arr) + 1):
            m = len(arr) - (r - l)
            if m < 2:
                continue
            seg = arr[l - 1:r]
            v = 0
            while v in seg:
                v += 1
            nxt = arr[:l - 1] + [v] + arr[r:]
            rest = search(nxt, left - 1)
            if rest is not None:
                return [[l, r]] + rest
    return None


def solve(nums: List[int]) -> List[List[int]]:
    depth = 1
    ops = search(nums, depth)
    while ops is None:
        depth += 1
        ops = search(nums, depth)
    return ops
