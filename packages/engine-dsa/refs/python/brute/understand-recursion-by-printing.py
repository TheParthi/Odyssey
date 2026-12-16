from typing import List


def solve(n: int) -> List[str]:
    def trace(k):
        if k == 0:
            return ['enter 0', 'exit 0']
        inner = trace(k - 1)
        return ['enter ' + str(k)] + inner + ['exit ' + str(k)]

    return trace(n)
