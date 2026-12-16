int solve(int n, vector<int>& batteries) {
    long long total = 0;
    for (int b : batteries) total += b;
    long long lo = 1, hi = total / n, best = 0;
    while (lo <= hi) {
        long long mid = (lo + hi) / 2;
        long long power = 0;
        for (int b : batteries) power += min((long long)b, mid);
        if (power >= (long long)n * mid) { best = mid; lo = mid + 1; }
        else hi = mid - 1;
    }
    return (int)best;
}
