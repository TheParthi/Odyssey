from typing import List


def solve(phrases: List[str]) -> List[str]:
    by_first = {}
    for j, p in enumerate(phrases):
        by_first.setdefault(p.split(' ')[0], []).append(j)
    found = set()
    for i, p in enumerate(phrases):
        tail = p.split(' ')[-1]
        for j in by_first.get(tail, []):
            if j != i:
                found.add(p + phrases[j][len(tail):])
    return sorted(found)
