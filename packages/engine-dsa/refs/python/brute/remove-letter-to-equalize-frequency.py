def solve(word: str) -> bool:
    for i in range(len(word)):
        rest = word[:i] + word[i + 1:]
        count = {}
        for ch in rest:
            count[ch] = count.get(ch, 0) + 1
        if len(set(count.values())) == 1:
            return True
    return False
