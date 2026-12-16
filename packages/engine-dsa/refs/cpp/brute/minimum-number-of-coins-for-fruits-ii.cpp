int solve(vector<int>& prices) {
    int n = prices.size();
    vector<long long> f(n, 0);
    for (int i = n - 1; i >= 0; i--) {
        if (2LL * i + 2 >= n) {
            f[i] = prices[i];
            continue;
        }
        long long best = f[i + 1];
        for (int j = i + 2; j <= 2 * i + 2; j++) {
            if (f[j] < best) best = f[j];
        }
        f[i] = prices[i] + best;
    }
    return (int)f[0];
}
