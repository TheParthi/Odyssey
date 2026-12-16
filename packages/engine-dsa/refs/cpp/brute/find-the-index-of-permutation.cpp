int solve(vector<int>& perm) {
    const long long MOD = 1000000007LL;
    int n = perm.size();
    vector<long long> fact(n + 1, 1);
    for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % MOD;
    long long rank = 0;
    for (int i = 0; i < n; i++) {
        long long smaller = 0;
        for (int j = i + 1; j < n; j++) {
            if (perm[j] < perm[i]) smaller++;
        }
        rank = (rank + smaller * fact[n - 1 - i]) % MOD;
    }
    return (int)rank;
}
