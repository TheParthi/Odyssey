from typing import List


def solve(nums: List[int]) -> int:
    count = {}
    for v in nums:
        count[v] = count.get(v, 0) + 1
    answer = -1
    for v, c in count.items():
        if c == 1:
            answer = v
    return answer
