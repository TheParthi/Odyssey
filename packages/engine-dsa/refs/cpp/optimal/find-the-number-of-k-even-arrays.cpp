int solve(int n, int m, int k) {
    const long long MOD = 1000000007LL;
    long long evens = m / 2, odds = m - evens;
    vector<long long> eo(k + 1, 0), ee(k + 1, 0);
    eo[0] = odds; ee[0] = evens;
    for (int i = 1; i < n; i++) {
        vector<long long> no(k + 1, 0), ne(k + 1, 0);
        for (int j = 0; j <= k; j++) {
            no[j] = (eo[j] + ee[j]) % MOD * odds % MOD;
            ne[j] = eo[j] * evens % MOD;
            if (j > 0) ne[j] = (ne[j] + ee[j - 1] * evens) % MOD;
        }
        eo = no; ee = ne;
    }
    return (int)((eo[k] + ee[k]) % MOD);
}
