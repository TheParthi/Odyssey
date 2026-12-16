static bool wolMoverWins(int m) {
    bool hasMove = false;
    for (int f = 2; f < m; f++) {
        if (m % f == 0) {
            hasMove = true;
            bool next = wolMoverWins(f);
            if (!next) return true;
        }
    }
    return !hasMove;
}

string solve(int n) {
    return wolMoverWins(n) ? "William" : "Jax";
}
