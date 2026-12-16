from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    rank = {}
    for x in sorted(nums):
        if x not in rank:
            rank[x] = len(rank) + 1
    return [rank[x] for x in nums]
