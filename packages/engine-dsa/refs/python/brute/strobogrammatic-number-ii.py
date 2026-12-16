from typing import List


def solve(n: int) -> List[str]:
    flip = {'0': '0', '1': '1', '6': '9', '8': '8', '9': '6'}
    res = []

    def build(cur: str) -> None:
        if len(cur) == n:
            if ''.join(flip[d] for d in reversed(cur)) == cur:
                res.append(cur)
            return
        for d in ('1689' if cur == '' and n > 1 else '01689'):
            build(cur + d)

    build('')
    return res
