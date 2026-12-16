static int dropsSEB(int e, int f) {
    if (f == 0) return 0;
    if (e == 1) return f;
    int best = f;
    for (int x = 1; x <= f; x++) best = min(best, 1 + max(dropsSEB(e - 1, x - 1), dropsSEB(e, f - x)));
    return best;
}

int solve(int eggs, int floors) { return dropsSEB(eggs, floors); }
