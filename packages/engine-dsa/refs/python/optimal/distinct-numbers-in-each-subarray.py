from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    count = {}
    ans = []
    for i, x in enumerate(nums):
        count[x] = count.get(x, 0) + 1
        if i >= k:
            out = nums[i - k]
            count[out] -= 1
            if count[out] == 0:
                del count[out]
        if i >= k - 1:
            ans.append(len(count))
    return ans
