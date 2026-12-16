from typing import List


def solve(intervals: List[List[int]], k: int) -> int:
    groups = []
    for a, b in sorted(intervals, key=lambda x: x[0]):
        if groups and a <= groups[-1][1]:
            groups[-1][1] = max(groups[-1][1], b)
        else:
            groups.append([a, b])
    most = 0
    j = 0
    for i in range(len(groups)):
        while j + 1 < len(groups) and groups[j + 1][0] <= groups[i][1] + k:
            j += 1
        most = max(most, j - i)
    return len(groups) - most
