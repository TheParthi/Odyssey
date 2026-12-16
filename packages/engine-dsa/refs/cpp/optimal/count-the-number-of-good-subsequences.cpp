int solve(string s) {
    const long long M = 1000000007LL;
    vector<int> cnt(26, 0);
    for (char ch : s) cnt[ch - 'a']++;
    int n = s.size();
    vector<long long> fact(n + 1), inv(n + 2), invFact(n + 1);
    fact[0] = 1;
    for (int i = 1; i <= n; i++) fact[i] = fact[i - 1] * i % M;
    inv[1] = 1;
    for (int i = 2; i <= n; i++) inv[i] = (M - (M / i) * inv[M % i] % M) % M;
    invFact[0] = 1;
    for (int i = 1; i <= n; i++) invFact[i] = invFact[i - 1] * inv[i] % M;
    int top = *max_element(cnt.begin(), cnt.end());
    long long total = 0;
    for (int k = 1; k <= top; k++) {
        long long prod = 1;
        for (int c : cnt) if (c >= k) prod = prod * (1 + fact[c] * invFact[k] % M * invFact[c - k] % M) % M;
        total = (total + prod - 1 + M) % M;
    }
    return (int)total;
}
