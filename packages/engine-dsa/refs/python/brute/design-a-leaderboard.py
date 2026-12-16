from typing import Any, List, Optional


class BruteLeaderboard:
    def __init__(self):
        self.score = {}

    def addScore(self, playerId, score):
        self.score[playerId] = self.score.get(playerId, 0) + score

    def top(self, K):
        all_scores = sorted(self.score.values(), reverse=True)
        total = 0
        for t in range(K):
            total += all_scores[t]
        return total

    def reset(self, playerId):
        self.score.pop(playerId, None)


def solve(ops: List[Op]) -> List[Optional[int]]:
    board = BruteLeaderboard()
    out = []
    for o in ops:
        if o.op == 'add':
            board.addScore(o.a1, o.a2)
            out.append(None)
        elif o.op == 'top':
            out.append(board.top(o.a1))
        else:
            board.reset(o.a1)
            out.append(None)
    return out
