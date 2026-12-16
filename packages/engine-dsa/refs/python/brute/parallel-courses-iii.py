from typing import Any, List, Optional

def solve(n: int, relations: List[List[int]], time: List[int]) -> int:
    prereqs = [[] for _ in range(n + 1)]
    for a, b in relations:
        prereqs[b].append(a)

    def finish(course):
        start = 0
        for before in prereqs[course]:
            start = max(start, finish(before))
        return start + time[course - 1]

    answer = 0
    for c in range(1, n + 1):
        answer = max(answer, finish(c))
    return answer
