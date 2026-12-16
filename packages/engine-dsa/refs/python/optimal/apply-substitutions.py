from typing import List


def solve(replacements: List[List[str]], text: str) -> str:
    value = {k: v for k, v in replacements}
    done = {}

    def expand(key):
        if key in done:
            return done[key]
        parts = value[key].split('%')
        out = ''.join(expand(p) if i % 2 == 1 else p for i, p in enumerate(parts))
        done[key] = out
        return out

    top = text.split('%')
    return ''.join(expand(p) if j % 2 == 1 else p for j, p in enumerate(top))
