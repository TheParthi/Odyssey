from typing import List


def solve(candidates: List[int], target: int) -> List[List[int]]:
    nums = sorted(candidates)
    out = []
    pick = []

    def go(i: int) -> None:
        if i == len(nums):
            if sum(pick) == target:
                out.append(list(pick))
            return
        for c in range(target // nums[i], -1, -1):
            pick.extend([nums[i]] * c)
            go(i + 1)
            del pick[len(pick) - c:]

    go(0)
    return out
