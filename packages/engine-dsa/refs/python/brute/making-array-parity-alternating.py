from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    wrongs = [[], []]
    for i in range(n):
        wrongs[1 if abs(nums[i]) % 2 == i % 2 else 0].append(i)
    ops = min(len(wrongs[0]), len(wrongs[1]))
    rng = None
    for wrong in wrongs:
        if len(wrong) != ops:
            continue
        for mask in range(1 << len(wrong)):
            b = list(nums)
            for k in range(len(wrong)):
                b[wrong[k]] += 1 if (mask >> k) & 1 else -1
            spread = max(b) - min(b)
            if rng is None or spread < rng:
                rng = spread
    return [ops, rng]
