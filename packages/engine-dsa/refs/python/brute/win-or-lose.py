def solve(n: int) -> str:
    def mover_wins(m):
        has_move = False
        for f in range(2, m):
            if m % f == 0:
                has_move = True
                if not mover_wins(f):
                    return True
        return not has_move

    return 'William' if mover_wins(n) else 'Jax'
