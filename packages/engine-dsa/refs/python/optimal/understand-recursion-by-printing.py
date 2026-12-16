from typing import List


def solve(n: int) -> List[str]:
    out = []

    def trace(k):
        out.append("enter " + str(k))
        if k > 0:
            trace(k - 1)
        out.append("exit " + str(k))

    trace(n)
    return out
