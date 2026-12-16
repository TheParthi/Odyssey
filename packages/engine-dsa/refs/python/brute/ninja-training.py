from typing import Any, List, Optional

def solve(points: List[List[int]]) -> int:
    def best(day, last):
        if day < 0:
            return 0
        most = 0
        for task in range(3):
            if task != last:
                most = max(most, points[day][task] + best(day - 1, task))
        return most

    return best(len(points) - 1, 3)
