int solve(int n, vector<int>& batteries) {
    long long total = 0;
    for (int b : batteries) total += b;
    long long best = 0;
    for (long long t = 1; t <= total / n; t++) {
        long long power = 0;
        for (int b : batteries) power += min((long long)b, t);
        if (power >= n * t) best = t;
    }
    return (int)best;
}
