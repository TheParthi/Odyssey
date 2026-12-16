from typing import Any, List, Optional

def solve(contracts: List[List[int]]) -> int:
    jobs = sorted(contracts, key=lambda c: c[0])

    def best(i, free):
        if i == len(jobs):
            return 0
        skip = best(i + 1, free)
        take = 0
        if jobs[i][0] >= free:
            take = jobs[i][2] + best(i + 1, jobs[i][1] + 1)
        return max(skip, take)

    return best(0, 1)
