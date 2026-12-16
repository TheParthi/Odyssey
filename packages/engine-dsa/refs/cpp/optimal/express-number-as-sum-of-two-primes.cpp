bool solve(int n) {
    vector<bool> prime(n + 1, true);
    prime[0] = prime[1] = false;
    for (int p = 2; p * p <= n; p++) {
        if (!prime[p]) continue;
        for (int m = p * p; m <= n; m += p) prime[m] = false;
    }
    for (int a = 2; a <= n / 2; a++) if (prime[a] && prime[n - a]) return true;
    return false;
}
