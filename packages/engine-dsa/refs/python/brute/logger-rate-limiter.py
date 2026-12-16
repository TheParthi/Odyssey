from typing import Any, List, Optional


class BruteLogger:
    def __init__(self):
        self.printed = []

    def shouldPrintMessage(self, t, msg):
        for time, m in self.printed:
            if m == msg and t - time < 10:
                return False
        self.printed.append((t, msg))
        return True


def solve(ops: List[Op]) -> List[bool]:
    logger = BruteLogger()
    out = []
    for o in ops:
        out.append(logger.shouldPrintMessage(o.a0, o.a1))
    return out
