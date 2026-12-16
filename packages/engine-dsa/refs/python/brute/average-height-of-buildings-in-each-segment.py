from typing import List


def solve(buildings: List[List[int]]) -> List[List[int]]:
    if not buildings:
        return []
    lo = min(b[0] for b in buildings)
    hi = max(b[1] for b in buildings)
    result: List[List[int]] = []
    for x in range(lo, hi):
        total = 0
        count = 0
        for start, end, height in buildings:
            if start <= x < end:
                total += height
                count += 1
        if count == 0:
            continue
        avg = total // count
        if result and result[-1][1] == x and result[-1][2] == avg:
            result[-1][1] = x + 1
        else:
            result.append([x, x + 1, avg])
    return result
