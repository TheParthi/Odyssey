from typing import List


def solve(numbers: List[str]) -> bool:
    kids = [{}]
    end = [False]
    for num in numbers:
        node = 0
        for d in num:
            if end[node]:
                return False
            if d not in kids[node]:
                kids[node][d] = len(kids)
                kids.append({})
                end.append(False)
            node = kids[node][d]
        if kids[node]:
            return False
        end[node] = True
    return True
