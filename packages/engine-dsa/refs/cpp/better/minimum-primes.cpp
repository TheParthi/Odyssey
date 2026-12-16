static int fewestMemo(int rest, vector<int>& primes, vector<int>& memo) {
    if (rest == 0) return 0;
    if (memo[rest] != -2) return memo[rest];
    int best = INT_MAX;
    for (int p : primes) {
        if (p <= rest) {
            int sub = fewestMemo(rest - p, primes, memo);
            if (sub != INT_MAX) best = min(best, 1 + sub);
        }
    }
    memo[rest] = best;
    return best;
}

int solve(int n, int m) {
    vector<int> primes;
    for (int x = 2; (int)primes.size() < m; x++) {
        bool isPrime = true;
        for (int d = 2; d * d <= x; d++) if (x % d == 0) isPrime = false;
        if (isPrime) primes.push_back(x);
    }
    vector<int> memo(n + 1, -2);
    int ans = fewestMemo(n, primes, memo);
    return ans == INT_MAX ? -1 : ans;
}
