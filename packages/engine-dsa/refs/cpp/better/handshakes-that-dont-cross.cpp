static long long waysHSM(int m, vector<long long>& memo) {
    const long long MOD = 1000000007LL;
    if (m == 0) return 1;
    if (memo[m] != -1) return memo[m];
    long long total = 0;
    for (int a = 0; a < m; a += 2) total = (total + waysHSM(a, memo) * waysHSM(m - 2 - a, memo)) % MOD;
    return memo[m] = total;
}

int solve(int numPeople) { vector<long long> memo(numPeople + 1, -1); return (int)waysHSM(numPeople, memo); }
