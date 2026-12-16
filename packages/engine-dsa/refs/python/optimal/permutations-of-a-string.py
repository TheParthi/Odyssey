from typing import List


def solve(s: str) -> List[str]:
    chars = sorted(s)
    used = [False] * len(chars)
    out = []

    def build(path):
        if len(path) == len(chars):
            out.append(path)
            return
        for i in range(len(chars)):
            if used[i]:
                continue
            if i > 0 and chars[i] == chars[i - 1] and not used[i - 1]:
                continue
            used[i] = True
            build(path + chars[i])
            used[i] = False

    build('')
    return out
