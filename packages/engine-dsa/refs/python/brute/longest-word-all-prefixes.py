from typing import List


def solve(words: List[str]) -> str:
    best = ''
    for w in words:
        ok = True
        length = 1
        while length < len(w) and ok:
            ok = w[:length] in words
            length += 1
        if not ok:
            continue
        if len(w) > len(best) or (len(w) == len(best) and w < best):
            best = w
    return 'None' if best == '' else best
