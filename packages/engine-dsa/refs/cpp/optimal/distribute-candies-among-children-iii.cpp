int solve(int n, int limit) {
    auto pairs = [](long long k) { return k < 2 ? 0LL : k * (k - 1) / 2; };
    if (n > 3 * limit) return 0;
    return (int)(pairs(n + 2) - 3 * pairs(n - limit + 1) + 3 * pairs(n - 2 * limit));
}
