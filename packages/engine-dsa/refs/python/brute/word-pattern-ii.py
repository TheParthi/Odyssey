def solve(pattern: str, s: str) -> bool:
    p = len(pattern)

    def fits(pieces):
        to_word = {}
        to_letter = {}
        for i in range(p):
            c = pattern[i]
            w = pieces[i]
            if c in to_word and to_word[c] != w:
                return False
            if w in to_letter and to_letter[w] != c:
                return False
            to_word[c] = w
            to_letter[w] = c
        return True

    def cut(start, pieces):
        if len(pieces) == p:
            return start == len(s) and fits(pieces)
        for end in range(start + 1, len(s) + 1):
            if cut(end, pieces + [s[start:end]]):
                return True
        return False

    return cut(0, [])
