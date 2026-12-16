static int fewestPrimes(int rest, vector<int>& primes) {
    if (rest == 0) return 0;
    int best = INT_MAX;
    for (int p : primes) {
        if (p <= rest) {
            int sub = fewestPrimes(rest - p, primes);
            if (sub != INT_MAX) best = min(best, 1 + sub);
        }
    }
    return best;
}

int solve(int n, int m) {
    vector<int> primes;
    for (int x = 2; (int)primes.size() < m; x++) {
        bool isPrime = true;
        for (int d = 2; d * d <= x; d++) if (x % d == 0) isPrime = false;
        if (isPrime) primes.push_back(x);
    }
    int ans = fewestPrimes(n, primes);
    return ans == INT_MAX ? -1 : ans;
}
