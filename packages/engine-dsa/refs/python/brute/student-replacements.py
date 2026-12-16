from typing import List


def solve(ranks: List[int]) -> int:
    count = 0
    for i in range(1, len(ranks)):
        if all(ranks[j] > ranks[i] for j in range(i)):
            count += 1
    return count
