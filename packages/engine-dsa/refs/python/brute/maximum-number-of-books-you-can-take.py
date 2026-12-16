from typing import List


def solve(books: List[int]) -> int:
    best = 0
    for r in range(len(books)):
        take = books[r]
        total = take
        j = r - 1
        while j >= 0 and take > 1:
            take = min(books[j], take - 1)
            total += take
            j -= 1
        best = max(best, total)
    return best
