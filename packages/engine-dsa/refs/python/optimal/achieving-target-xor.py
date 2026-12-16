from typing import List


def solve(nums: List[int], target: int) -> int:
    most = {0: 0}
    for x in nums:
        nxt = dict(most)
        for value, kept in most.items():
            joined = value ^ x
            if nxt.get(joined, -1) < kept + 1:
                nxt[joined] = kept + 1
        most = nxt
    if target not in most:
        return -1
    return len(nums) - most[target]
