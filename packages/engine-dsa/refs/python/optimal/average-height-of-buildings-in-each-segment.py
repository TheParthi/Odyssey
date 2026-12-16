from typing import List


def solve(buildings: List[List[int]]) -> List[List[int]]:
    height_at = {}
    count_at = {}
    for start, end, height in buildings:
        height_at[start] = height_at.get(start, 0) + height
        height_at[end] = height_at.get(end, 0) - height
        count_at[start] = count_at.get(start, 0) + 1
        count_at[end] = count_at.get(end, 0) - 1
    points = sorted(height_at)
    result = []
    total = count = 0
    for i in range(len(points) - 1):
        total += height_at[points[i]]
        count += count_at[points[i]]
        if count == 0:
            continue
        avg = total // count
        if result and result[-1][1] == points[i] and result[-1][2] == avg:
            result[-1][1] = points[i + 1]
        else:
            result.append([points[i], points[i + 1], avg])
    return result
