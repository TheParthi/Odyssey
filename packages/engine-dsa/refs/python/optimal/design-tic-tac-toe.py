from typing import List


class TicTacToe:
    def __init__(self, n: int) -> None:
        self.n = n
        self.rows = [0] * n
        self.cols = [0] * n
        self.diag = 0
        self.anti = 0

    def move(self, row: int, col: int, player: int) -> int:
        add = 1 if player == 1 else -1
        self.rows[row] += add
        self.cols[col] += add
        if row == col:
            self.diag += add
        if row + col == self.n - 1:
            self.anti += add
        goal = add * self.n
        if goal in (self.rows[row], self.cols[col], self.diag, self.anti):
            return player
        return 0


def solve(n: int, moves: List[List[int]]) -> List[int]:
    game = TicTacToe(n)
    return [game.move(r, c, p) for r, c, p in moves]
