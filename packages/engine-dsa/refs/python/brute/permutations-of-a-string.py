from typing import List


def solve(s: str) -> List[str]:
    used = [False] * len(s)
    found = set()

    def build(path: str) -> None:
        if len(path) == len(s):
            found.add(path)
            return
        for i in range(len(s)):
            if not used[i]:
                used[i] = True
                build(path + s[i])
                used[i] = False

    build('')
    return sorted(found)
