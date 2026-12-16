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

    def move(self):
        nr, nc = self.r + DR[self.dir], self.c + DC[self.dir]
        if nr < 0 or nr >= len(self.room) or nc < 0 or nc >= len(self.room[nr]) or self.room[nr][nc] != 1:
            return False
        self.r, self.c = nr, nc
        return True

    def turnRight(self):
        self.dir = (self.dir + 1) % 4

    def clean(self):
        self.cleaned.append([self.r, self.c])


def solve(room: List[List[int]], row: int, col: int) -> List[List[int]]:
    robot = Robot(room, row, col)
    state = {'heading': 0}

    def face(d):
        while state['heading'] != d:
            robot.turnRight()
            state['heading'] = (state['heading'] + 1) % 4

    seen = {(0, 0)}
    paths = [[]]
    head = 0
    while head < len(paths):
        path = paths[head]
        head += 1
        pr = pc = 0
        for d in path:
            face(d)
            robot.move()
            pr += DR[d]
            pc += DC[d]
        robot.clean()
        for d in range(4):
            key = (pr + DR[d], pc + DC[d])
            if key not in seen:
                seen.add(key)
                face(d)
                if robot.move():
                    paths.append(path + [d])
                    face((d + 2) % 4)
                    robot.move()
        for s in range(len(path) - 1, -1, -1):
            face((path[s] + 2) % 4)
            robot.move()
    return sorted(robot.cleaned)
