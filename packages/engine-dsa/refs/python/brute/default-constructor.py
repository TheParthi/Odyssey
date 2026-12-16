from typing import List


def solve(count: int) -> List[Result]:
    made = []
    for _ in range(count):
        s = Result()
        s.age = 0
        made.append(s)
    return made
