from typing import List


def solve(nums: List[int], maximumBit: int) -> List[int]:
    limit = 1 << maximumBit
    answer = []
    for ln in range(len(nums), 0, -1):
        x = 0
        for i in range(ln):
            x ^= nums[i]
        best_k = 0
        for k in range(limit):
            if (x ^ k) > (x ^ best_k):
                best_k = k
        answer.append(best_k)
    return answer
