bool solve(int n, int k) {
    vector<int> primes;
    for (int x = 2; x <= n; x++) {
        bool prime = true;
        for (int d = 2; d * d <= x; d++) {
            if (x % d == 0) {
                prime = false;
                break;
            }
        }
        if (prime) primes.push_back(x);
    }
    int count = 0;
    for (size_t i = 0; i + 1 < primes.size(); i++) {
        int s = primes[i] + primes[i + 1] + 1;
        if (s <= n && find(primes.begin(), primes.end(), s) != primes.end()) count++;
    }
    return count >= k;
}
