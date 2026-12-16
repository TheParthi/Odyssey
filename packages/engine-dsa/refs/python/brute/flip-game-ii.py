def solve(s: str) -> bool:
    def can_win(board):
        for i in range(len(board) - 1):
            if board[i] == '+' and board[i + 1] == '+':
                nxt = board[:i] + '--' + board[i + 2:]
                if not can_win(nxt):
                    return True
        return False

    return can_win(s)
