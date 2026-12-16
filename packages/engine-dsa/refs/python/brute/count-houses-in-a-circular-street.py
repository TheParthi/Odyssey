from typing import Any, List, Optional


class BruteStreet:
    def __init__(self, doors):
        self.doors = list(doors)
        self.at = 0

    def isDoorOpen(self):
        return self.doors[self.at] == 1

    def openDoor(self):
        self.doors[self.at] = 1

    def closeDoor(self):
        self.doors[self.at] = 0

    def moveRight(self):
        self.at = (self.at + 1) % len(self.doors)

    def moveLeft(self):
        self.at = (self.at + len(self.doors) - 1) % len(self.doors)


def solve(doors: List[int], k: int) -> int:
    street = BruteStreet(doors)
    for _ in range(k):
        street.closeDoor()
        street.moveRight()
    street.openDoor()
    for d in range(1, k + 1):
        for _ in range(d):
            street.moveRight()
        open_here = street.isDoorOpen()
        for _ in range(d):
            street.moveLeft()
        if open_here:
            return d
    return 0
