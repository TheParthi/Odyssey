from typing import List


def solve(jobs: List[int], workers: List[int]) -> int:
    n = len(jobs)
    used = [False] * n
    best = [None]

    def assign(k: int, worst: int) -> None:
        if k == n:
            if best[0] is None or worst < best[0]:
                best[0] = worst
            return
        for w in range(n):
            if not used[w]:
                used[w] = True
                assign(k + 1, max(worst, -(-jobs[k] // workers[w])))
                used[w] = False

    assign(0, 0)
    return best[0]
