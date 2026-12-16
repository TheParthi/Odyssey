from typing import List


def solve(values: List[int]) -> str:
    score = 0
    for i in range(0, len(values) - 1, 2):
        score += 1 if values[i] > values[i + 1] else -1
    return "Even" if score > 0 else "Odd" if score < 0 else "Tie"
