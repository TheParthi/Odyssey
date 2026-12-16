int digitSteps(int rest) {
    if (rest == 0) return 0;
    int best = INT_MAX;
    int x = rest;
    while (x > 0) {
        int d = x % 10;
        x /= 10;
        if (d > 0) best = min(best, 1 + digitSteps(rest - d));
    }
    return best;
}

int solve(int n) {
    return digitSteps(n);
}
