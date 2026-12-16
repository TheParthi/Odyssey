from typing import Any, List, Optional

def solve(tokens: Any) -> Any:
    def largest_number(lst):
        best = None
        for x in lst:
            if best is None or x > best:
                best = x
        return best

    def longest_word(lst):
        best = None
        for x in lst:
            if best is None or len(x) > len(best):
                best = x
        return best

    numbers = [t for t in tokens if isinstance(t, (int, float)) and not isinstance(t, bool)]
    words = [t for t in tokens if isinstance(t, str)]
    n = largest_number(numbers)
    w = longest_word(words)
    return 'largest number: ' + ('none' if n is None else str(int(n))) + '; longest word: ' + ('none' if w is None else w)
