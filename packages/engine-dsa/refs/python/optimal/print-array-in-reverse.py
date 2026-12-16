from typing import List


def solve(nums: List[int]) -> str:
    out: List[int] = []

    def back(i: int) -> None:
        if i < 0:
            return
        out.append(nums[i])
        back(i - 1)

    back(len(nums) - 1)
    return ' '.join(str(v) for v in out)
