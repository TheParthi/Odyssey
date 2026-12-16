static int ktPaths(int rest, bool heavy, int k, int d) {
    const int MOD = 1000000007;
    if (rest == 0) return heavy ? 1 : 0;
    int ways = 0;
    for (int w = 1; w <= k && w <= rest; w++) ways = (ways + ktPaths(rest - w, heavy || w >= d, k, d)) % MOD;
    return ways;
}

int solve(int n, int k, int d) {
    return ktPaths(n, false, k, d);
}
