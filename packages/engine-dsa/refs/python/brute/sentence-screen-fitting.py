from typing import List


def solve(sentence: List[str], rows: int, cols: int) -> int:
    count = 0
    w = 0
    for _ in range(rows):
        used = 0
        while used + len(sentence[w]) <= cols:
            used += len(sentence[w]) + 1
            w += 1
            if w == len(sentence):
                w = 0
                count += 1
    return count
