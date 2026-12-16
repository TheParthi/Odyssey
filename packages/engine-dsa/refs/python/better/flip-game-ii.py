def solve(s: str) -> bool:
    memo = {}

    def can_win(board):
        if board in memo:
            return memo[board]
        for i in range(len(board) - 1):
            if board[i] == '+' and board[i + 1] == '+':
                nxt = board[:i] + '--' + board[i + 2:]
                if not can_win(nxt):
                    memo[board] = True
                    return True
        memo[board] = False
        return False

    return can_win(s)
