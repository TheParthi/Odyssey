from typing import Any, List, Optional

def solve(peaks: List[List[int]]) -> int:
    count = 0
    for i in range(len(peaks)):
        hidden = False
        for j in range(len(peaks)):
            if j != i and abs(peaks[i][0] - peaks[j][0]) <= peaks[j][1] - peaks[i][1]:
                hidden = True
        if not hidden:
            count += 1
    return count
