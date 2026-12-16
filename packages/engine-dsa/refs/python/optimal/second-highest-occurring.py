from typing import List


def solve(nums: List[int]) -> int:
    freq = {}
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
    first = second = 0
    for c in freq.values():
        if c > first:
            second, first = first, c
        elif second < c < first:
            second = c
    answer = -1
    for x, c in freq.items():
        if c == second and (answer == -1 or x < answer):
            answer = x
    return answer
