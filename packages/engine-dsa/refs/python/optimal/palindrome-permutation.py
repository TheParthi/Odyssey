def solve(s: str) -> bool:
    open_ = set()
    for ch in s:
        if ch in open_:
            open_.remove(ch)
        else:
            open_.add(ch)
    return len(open_) <= 1
