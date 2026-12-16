vector<int> solve(int n) {
    vector<int> primes;
    for (int i = 2; i <= n; i++) {
        bool prime = true;
        for (int j = 2; j < i; j++) if (i % j == 0) { prime = false; break; }
        if (prime) primes.push_back(i);
    }
    return primes;
}
