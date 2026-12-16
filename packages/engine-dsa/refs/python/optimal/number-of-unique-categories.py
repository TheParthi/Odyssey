from typing import List


def solve(categories: List[int]) -> int:
    reps = []
    for i in range(len(categories)):
        if not any(categories[i] == categories[r] for r in reps):
            reps.append(i)
    return len(reps)
