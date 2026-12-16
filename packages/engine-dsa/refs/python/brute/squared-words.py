from typing import List


def solve(words: List[str]) -> List[List[str]]:
    found = []
    for top in words:
        for left in words:
            for right in words:
                for bottom in words:
                    if (len({top, left, right, bottom}) == 4
                            and top[0] == left[0]
                            and top[3] == right[0]
                            and left[3] == bottom[0]
                            and right[3] == bottom[3]):
                        found.append([top, left, right, bottom])
    found.sort(key=lambda q: ' '.join(q))
    return found
