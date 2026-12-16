from typing import List


def solve(nums: List[int]) -> List[str]:
    size = 0
    cap = 0
    lines = []
    for _ in range(len(nums)):
        size += 1
        if size > cap:
            cap = 1 if cap == 0 else cap * 2
        lines.append(f"{size} {cap}")
    return lines
