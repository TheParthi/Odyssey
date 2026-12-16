from typing import List


def solve(words: List[str]) -> List[List[str]]:
    by_first = {}
    for w in words:
        by_first.setdefault(w[0], []).append(w)
    found = []
    for top in words:
        for left in by_first.get(top[0], []):
            if left == top:
                continue
            for right in by_first.get(top[3], []):
                if right == top or right == left:
                    continue
                for bottom in by_first.get(left[3], []):
                    if bottom != top and bottom != left and bottom != right and bottom[3] == right[3]:
                        found.append([top, left, right, bottom])
    found.sort(key=lambda q: ' '.join(q))
    return found
