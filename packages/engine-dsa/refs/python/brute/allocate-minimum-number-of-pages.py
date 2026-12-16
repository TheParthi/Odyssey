from typing import Any, List, Optional


def solve(pages: List[int], m: int) -> int:
    if m > len(pages):
        return -1

    def best(start, left):
        if left == 1:
            return sum(pages[start:])
        answer = float('inf')
        run = 0
        for end in range(start, len(pages) - left + 1):
            run += pages[end]
            worst = max(run, best(end + 1, left - 1))
            answer = min(answer, worst)
        return answer

    return best(0, m)
