from typing import List


def solve(nums: List[int], a: int, b: int) -> int:
    pre = [0]
    for i in range(len(nums)):
        pre.append(pre[i] + nums[i])
    best = None
    for j in range(a, len(nums) + 1):
        for s in range(max(0, j - b), j - a + 1):
            v = pre[j] - pre[s]
            if best is None or v > best:
                best = v
    return best
