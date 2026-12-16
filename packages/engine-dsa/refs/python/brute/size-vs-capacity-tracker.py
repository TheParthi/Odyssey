from typing import List


def solve(nums: List[int]) -> List[str]:
    store = []
    cap = 0
    size = 0
    lines = []
    for x in nums:
        if size == cap:
            bigger = [None] * (1 if cap == 0 else cap * 2)
            for i in range(size):
                bigger[i] = store[i]
            store = bigger
            cap = len(bigger)
        store[size] = x
        size += 1
        lines.append(f"{size} {cap}")
    return lines
