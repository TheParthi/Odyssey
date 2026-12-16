static long long buildKEB(int n, int m, int k, int i, int prev, int pairs) {
    const long long MOD = 1000000007LL;
    if (i == n) return pairs == k ? 1 : 0;
    long long count = 0;
    for (int x = 1; x <= m; x++) {
        int both = i > 0 && prev % 2 == 0 && x % 2 == 0 ? 1 : 0;
        count = (count + buildKEB(n, m, k, i + 1, x, pairs + both)) % MOD;
    }
    return count;
}

int solve(int n, int m, int k) { return (int)buildKEB(n, m, k, 0, 0, 0); }
