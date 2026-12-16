def solve(word: str, abbr: str) -> bool:
    i = j = 0
    while i < len(word) and j < len(abbr):
        if '0' <= abbr[j] <= '9':
            if abbr[j] == '0':
                return False
            num = 0
            while j < len(abbr) and '0' <= abbr[j] <= '9':
                num = num * 10 + int(abbr[j])
                j += 1
            i += num
        else:
            if word[i] != abbr[j]:
                return False
            i += 1
            j += 1
    return i == len(word) and j == len(abbr)
