int ceilLog2(long long n) {
    int bits = 0;
    while ((1LL << bits) < n) bits++;
    return bits;
}

// Returns the cost of size n, or LLONG_MAX once it overflows.
long long costOf(const string& t, long long n) {
    if (t == "LINEAR") return n;
    if (t == "QUADRATIC") return n > 3037000499LL ? LLONG_MAX : n * n;
    if (t == "CUBIC") return n > 2097151LL ? LLONG_MAX : n * n * n;
    if (t == "NLOGN") return n <= 1 ? 0 : n * ceilLog2(n);
    if (t == "EXPONENTIAL") return n >= 62 ? LLONG_MAX : (1LL << n);
    long long f = 1;
    for (long long k = 2; k <= n; k++) {
        if (f > LLONG_MAX / k) return LLONG_MAX;
        f *= k;
    }
    return f;
}

vector<int> solve(vector<Query>& queries) {
    vector<int> out;
    for (auto& q : queries) {
        long long budget = q.a1;
        long long n = 0, best = -1;
        long long c = costOf(q.op, n);
        while (c <= budget && n <= 1000000000LL) {
            best = n;
            n++;
            c = costOf(q.op, n);
        }
        out.push_back((int)best);
    }
    return out;
}
