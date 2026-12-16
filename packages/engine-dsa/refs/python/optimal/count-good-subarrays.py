from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    B = max(1, max(nums).bit_length())
    left = [-1] * n
    last = [-1] * B
    last_same = {}
    for p, v in enumerate(nums):
        wall = last_same.get(v, -1)
        for b in range(B):
            if (v >> b) & 1 == 0:
                if last[b] > wall:
                    wall = last[b]
            else:
                last[b] = p
        left[p] = wall
        last_same[v] = p
    nxt = [n] * B
    total = 0
    for p in range(n - 1, -1, -1):
        v = nums[p]
        wall = n
        for b in range(B):
            if (v >> b) & 1 == 0:
                if nxt[b] < wall:
                    wall = nxt[b]
            else:
                nxt[b] = p
        total += (p - left[p]) * (wall - p)
    return total
