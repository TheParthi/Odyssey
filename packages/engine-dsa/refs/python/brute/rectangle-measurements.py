from typing import List


def solve(length: float, width: float) -> List[float]:
    sides = [length, width, length, width]
    perimeter = 0.0
    for side in sides:
        perimeter += side
    area = length * width
    return [area, perimeter]
