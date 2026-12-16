from typing import List


class Street:
    def __init__(self, doors):
        self.doors = doors[:]
        self.at = 0

    def is_door_open(self):
        return self.doors[self.at] == 1

    def open_door(self):
        self.doors[self.at] = 1

    def close_door(self):
        self.doors[self.at] = 0

    def move_right(self):
        self.at = (self.at + 1) % len(self.doors)


def solve(doors: List[int], k: int) -> int:
    s = Street(doors)
    for _ in range(k):
        s.close_door()
        s.move_right()
    s.open_door()
    s.move_right()
    count = 1
    while not s.is_door_open():
        count += 1
        s.move_right()
    return count
