from typing import List

DR = [-1, 0, 1, 0]
DC = [0, 1, 0, -1]


class Robot:
    def __init__(self, room, row, col):
        self.room = room
        self.r = row
        self.c = col
        self.dir = 0
        self.cleaned = []
        self.done = set()

    def move(self):
        nr, nc = self.r + DR[self.dir], self.c + DC[self.dir]
        if nr < 0 or nr >= len(self.room) or nc < 0 or nc >= len(self.room[nr]) or self.room[nr][nc] != 1:
            return False
        self.r, self.c = nr, nc
        return True

    def turnRight(self):
        self.dir = (self.dir + 1) % 4

    def clean(self):
        if (self.r, self.c) not in self.done:
            self.done.add((self.r, self.c))
            self.cleaned.append([self.r, self.c])


def solve(room: List[List[int]], row: int, col: int) -> List[List[int]]:
    robot = Robot(room, row, col)
    seen = set()

    def go_back():
        robot.turnRight()
        robot.turnRight()
        robot.move()
        robot.turnRight()
        robot.turnRight()

    def explore(r, c, d):
        seen.add((r, c))
        robot.clean()
        for k in range(4):
            nd = (d + k) % 4
            nr, nc = r + DR[nd], c + DC[nd]
            if (nr, nc) not in seen and robot.move():
                explore(nr, nc, nd)
                go_back()
            robot.turnRight()

    explore(0, 0, 0)
    return sorted(robot.cleaned)
