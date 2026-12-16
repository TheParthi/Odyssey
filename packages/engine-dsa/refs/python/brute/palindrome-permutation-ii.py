from typing import List


def solve(s: str) -> List[str]:
    letters = sorted(s)
    used = [False] * len(letters)
    out = []
    path = []

    def build() -> None:
        if len(path) == len(letters):
            p = ''.join(path)
            if p == p[::-1]:
                out.append(p)
            return
        for i in range(len(letters)):
            if used[i] or (i > 0 and letters[i] == letters[i - 1] and not used[i - 1]):
                continue
            used[i] = True
            path.append(letters[i])
            build()
            path.pop()
            used[i] = False

    build()
    return out
