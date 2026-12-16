def solve(n: int) -> int:
    def best(left, screen, buffer):
        if left == 0:
            return screen
        most = best(left - 1, screen + 1, buffer)
        if buffer > 0:
            most = max(most, best(left - 1, screen + buffer, buffer))
        if left >= 2 and screen > 0:
            most = max(most, best(left - 2, screen, screen))
        return most

    return best(n, 0, 0)
