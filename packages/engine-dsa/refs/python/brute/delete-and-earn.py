from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    vals = sorted(set(nums))

    def best(i, last_taken):
        if i == len(vals):
            return 0
        v = vals[i]
        skip = best(i + 1, last_taken)
        if last_taken == v - 1:
            return skip
        gain = sum(1 for x in nums if x == v) * v
        take = gain + best(i + 1, v)
        return max(skip, take)

    return best(0, -1)
