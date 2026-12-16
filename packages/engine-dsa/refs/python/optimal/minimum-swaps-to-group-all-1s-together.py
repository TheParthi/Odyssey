from typing import List


def solve(data: List[int]) -> int:
    ones = sum(data)
    inside = most = 0
    for right in range(len(data)):
        inside += data[right]
        if right >= ones:
            inside -= data[right - ones]
        most = max(most, inside)
    return ones - most
