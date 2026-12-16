from typing import Any


def solve(tokens: Any) -> Any:
    best_num = None
    best_word = None
    for t in tokens:
        if isinstance(t, str):
            if best_word is None or len(t) > len(best_word):
                best_word = t
        elif best_num is None or t > best_num:
            best_num = t
    n = 'none' if best_num is None else str(int(best_num))
    w = 'none' if best_word is None else best_word
    return f'largest number: {n}; longest word: {w}'
