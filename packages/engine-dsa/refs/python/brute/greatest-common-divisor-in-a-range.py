from typing import List


def solve(a: int, b: int, queries: List[List[int]]) -> List[int]:
    answers = []
    for low, high in queries:
        found = -1
        d = min(high, a, b)
        while d >= low:
            if a % d == 0 and b % d == 0:
                found = d
                break
            d -= 1
        answers.append(found)
    return answers
