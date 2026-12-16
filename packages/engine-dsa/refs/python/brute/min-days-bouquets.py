from typing import List


def solve(bloom: List[int], k: int, m: int) -> int:
    if m * k > len(bloom):
        return -1
    first, last = min(bloom), max(bloom)
    for d in range(first, last):
        run = made = 0
        for day in bloom:
            if day <= d:
                run += 1
                if run == k:
                    made += 1
                    run = 0
            else:
                run = 0
        if made >= m:
            return d
    return last
