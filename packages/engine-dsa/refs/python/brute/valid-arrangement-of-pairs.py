from typing import Any, List, Optional

def solve(pairs: List[List[int]]) -> List[List[int]]:
    order = sorted(range(len(pairs)), key=lambda i: (pairs[i][0], pairs[i][1]))
    used = [False] * len(pairs)
    route = []

    def place(last):
        if len(route) == len(pairs):
            return True
        for i in order:
            if used[i]:
                continue
            if last != -1 and pairs[i][0] != last:
                continue
            used[i] = True
            route.append(pairs[i])
            if place(pairs[i][1]):
                return True
            route.pop()
            used[i] = False
        return False

    place(-1)
    return route
