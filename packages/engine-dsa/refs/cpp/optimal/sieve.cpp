vector<int> solve(int n) {
    vector<bool> composite(max(n + 1, 0), false);
    vector<int> primes;
    for (int p = 2; p <= n; p++) {
        if (composite[p]) continue;
        primes.push_back(p);
        for (long long m = (long long)p * p; m <= n; m += p) composite[m] = true;
    }
    return primes;
}
