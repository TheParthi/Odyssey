int solve(int n, int m) {
    vector<int> primes;
    for (int x = 2; (int)primes.size() < m; x++) {
        bool isPrime = true;
        for (int d = 2; d * d <= x; d++) {
            if (x % d == 0) {
                isPrime = false;
                break;
            }
        }
        if (isPrime) primes.push_back(x);
    }
    const int INF = INT_MAX;
    vector<int> dp(n + 1, INF);
    dp[0] = 0;
    for (int a = 1; a <= n; a++)
        for (int p : primes)
            if (p <= a && dp[a - p] != INF && dp[a - p] + 1 < dp[a]) dp[a] = dp[a - p] + 1;
    return dp[n] == INF ? -1 : dp[n];
}
