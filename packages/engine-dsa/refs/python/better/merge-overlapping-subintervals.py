from typing import List


def solve(intervals: List[List[int]]) -> List[List[int]]:
    a = sorted(intervals, key=lambda x: x[0])
    out = []
    for i in range(len(a)):
        start, end = a[i][0], a[i][1]
        if out and end <= out[-1][1]:
            continue
        for j in range(i + 1, len(a)):
            if a[j][0] <= end:
                end = max(end, a[j][1])
            else:
                break
        out.append([start, end])
    return out
