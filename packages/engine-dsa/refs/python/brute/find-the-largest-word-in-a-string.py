def solve(s: str) -> str:
    words = s.split(" ")
    for i, word in enumerate(words):
        wins = True
        for j, other in enumerate(words):
            if len(other) > len(word) or (j < i and len(other) == len(word)):
                wins = False
        if wins:
            return word
    return ""
