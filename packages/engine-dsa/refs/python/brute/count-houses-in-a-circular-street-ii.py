from typing import Any, List, Optional


class Street:
    def __init__(self, doors):
        self.doors = list(doors)
        self.at = 0

    def is_door_open(self):
        return self.doors[self.at] == 1

    def close_door(self):
        self.doors[self.at] = 0

    def move_right(self):
        self.at = (self.at + 1) % len(self.doors)


def solve(doors: List[int], k: int) -> int:
    street = Street(doors)
    is_open = street.is_door_open()
    while not is_open:
        street.move_right()
        is_open = street.is_door_open()
    seen = []
    for _ in range(k):
        street.move_right()
        is_open = street.is_door_open()
        seen.append(is_open)
        if is_open:
            street.close_door()
    answer = 0
    for step in range(1, k + 1):
        if seen[step - 1]:
            answer = step
    return answer
