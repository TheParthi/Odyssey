from typing import List


def solve(a: int, b: int, queries: List[List[int]]) -> List[int]:
    x, y = a, b
    while y != 0:
        x, y = y, x % y
    g = x
    divs = []
    d = 1
    while d * d <= g:
        if g % d == 0:
            divs.append(d)
            if d * d != g:
                divs.append(g // d)
        d += 1
    divs.sort()
    answers = []
    for low, high in queries:
        lo, hi, pos = 0, len(divs) - 1, -1
        while lo <= hi:
            mid = (lo + hi) >> 1
            if divs[mid] <= high:
                pos = mid
                lo = mid + 1
            else:
                hi = mid - 1
        answers.append(divs[pos] if pos >= 0 and divs[pos] >= low else -1)
    return answers
