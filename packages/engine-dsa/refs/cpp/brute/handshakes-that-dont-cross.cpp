static long long waysHSB(int m) {
    const long long MOD = 1000000007LL;
    if (m == 0) return 1;
    long long total = 0;
    for (int a = 0; a < m; a += 2) total = (total + waysHSB(a) * waysHSB(m - 2 - a)) % MOD;
    return total;
}

int solve(int numPeople) { return (int)waysHSB(numPeople); }
