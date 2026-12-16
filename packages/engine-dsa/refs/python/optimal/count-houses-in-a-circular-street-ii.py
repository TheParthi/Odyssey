from typing import List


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
    open_ = street.is_door_open()
    while not open_:
        street.move_right()
        open_ = street.is_door_open()
    answer = 0
    for step in range(1, k + 1):
        street.move_right()
        open_ = street.is_door_open()
        if open_:
            answer = step
            street.close_door()
    return answer
