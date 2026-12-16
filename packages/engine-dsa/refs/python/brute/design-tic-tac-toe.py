from typing import List


class TicTacToeBrute:
    def __init__(self, n: int):
        self.n = n
        self.board = [[0] * n for _ in range(n)]

    def move(self, row: int, col: int, player: int) -> int:
        self.board[row][col] = player
        n = self.n
        row_win = col_win = True
        diag_win = row == col
        anti_win = row + col == n - 1
        for i in range(n):
            if self.board[row][i] != player:
                row_win = False
            if self.board[i][col] != player:
                col_win = False
            if self.board[i][i] != player:
                diag_win = False
            if self.board[i][n - 1 - i] != player:
                anti_win = False
        return player if row_win or col_win or diag_win or anti_win else 0


def solve(n: int, moves: List[List[int]]) -> List[int]:
    game = TicTacToeBrute(n)
    return [game.move(r, c, p) for r, c, p in moves]
