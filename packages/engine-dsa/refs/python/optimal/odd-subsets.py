from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    odd = next((j for j, x in enumerate(nums) if x & 1), -1)
    if odd == -1:
        return []
    rest = [x for j, x in enumerate(nums) if j != odd]
    result = []
    for mask in range(1 << len(rest)):
        parity = 0
        pick = []
        for i, v in enumerate(rest):
            if (mask >> i) & 1:
                parity ^= v & 1
                pick.append(v)
        if parity == 0:
            pick.append(nums[odd])
        result.append(pick)
    return result
