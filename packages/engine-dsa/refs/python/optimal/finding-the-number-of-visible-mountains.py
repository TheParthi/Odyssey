from typing import List


def solve(peaks: List[List[int]]) -> int:
    sp = sorted(((x - y, x + y) for x, y in peaks), key=lambda t: (t[0], -t[1]))
    n = len(sp)
    count = 0
    reach = 0
    for i in range(n):
        dup = (i > 0 and sp[i - 1] == sp[i]) or (i + 1 < n and sp[i + 1] == sp[i])
        if sp[i][1] > reach:
            reach = sp[i][1]
            if not dup:
                count += 1
    return count
