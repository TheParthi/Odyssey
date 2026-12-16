bool solve(int n, int k) {
    vector<char> isPrime(max(n + 1, 2), 1);
    isPrime[0] = 0;
    isPrime[1] = 0;
    for (long long p = 2; p * p <= n; p++)
        if (isPrime[p]) for (long long m = p * p; m <= n; m += p) isPrime[m] = 0;
    int count = 0, prev = 2;
    for (int q = 3; q <= n; q++) {
        if (isPrime[q]) {
            int s = prev + q + 1;
            if (s > n) break;
            if (isPrime[s]) count++;
            prev = q;
        }
    }
    return count >= k;
}
