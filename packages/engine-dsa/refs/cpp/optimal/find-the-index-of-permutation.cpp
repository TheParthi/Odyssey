int solve(vector<int>& perm) {
    const long long MOD = 1000000007LL;
    int n = perm.size();
    vector<long long> fact(n + 1, 1);
    for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % MOD;
    vector<int> tree(n + 1, 0);
    long long rank = 0;
    for (int i = 0; i < n; i++) {
        int seen = 0;
        for (int p = perm[i] - 1; p > 0; p -= p & -p) seen += tree[p];
        long long smaller = perm[i] - 1 - seen;
        rank = (rank + smaller * fact[n - 1 - i]) % MOD;
        for (int p = perm[i]; p <= n; p += p & -p) tree[p]++;
    }
    return (int)rank;
}
