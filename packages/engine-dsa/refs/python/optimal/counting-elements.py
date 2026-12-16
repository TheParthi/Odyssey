from typing import List


def solve(arr: List[int]) -> int:
    present = set(arr)
    return sum(1 for x in arr if x + 1 in present)
