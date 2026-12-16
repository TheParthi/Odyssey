from typing import List


def solve(nums: List[int], m: int) -> List[int]:
    answer = []
    for a in nums:
        best = 0
        for b in nums:
            diff = 0
            for bit in range(m):
                if ((a >> bit) & 1) != ((b >> bit) & 1):
                    diff += 1
            best = max(best, diff)
        answer.append(best)
    return answer
