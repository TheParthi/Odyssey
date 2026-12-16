from typing import List


def solve(arrival: List[int], departure: List[int]) -> int:
    most = 0
    for i in range(len(arrival)):
        here = sum(1 for j in range(len(arrival)) if arrival[j] <= arrival[i] <= departure[j])
        most = max(most, here)
    return most
