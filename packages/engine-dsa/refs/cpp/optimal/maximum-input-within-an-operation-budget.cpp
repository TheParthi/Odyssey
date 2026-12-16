static long long ceilLog2Budget(long long n) {
    long long bits = 0;
    while ((1LL << bits) < n) bits++;
    return bits;
}

static bool fitsBudget(const string& type, long long n, long long budget) {
    if (type == "LINEAR") return n <= budget;
    if (type == "QUADRATIC") return (double)n * n <= budget;
    if (type == "CUBIC") return (double)n * n * n <= budget;
    if (type == "EXPONENTIAL") return n < 63 && (1LL << n) <= budget;
    if (type == "NLOGN") return (double)n * ceilLog2Budget(n) <= budget;
    long long f = 1;
    for (long long k = 2; k <= n; k++) {
        f = f * k;
        if (f > budget) return false;
    }
    return f <= budget;
}

vector<int> solve(vector<Query>& queries) {
    vector<int> out;
    for (auto& q : queries) {
        long long budget = q.a1;
        long long lo = 0, hi = min(1000000000LL, budget + 1), best = -1;
        while (lo <= hi) {
            long long mid = (lo + hi) / 2;
            if (fitsBudget(q.op, mid, budget)) { best = mid; lo = mid + 1; } else hi = mid - 1;
        }
        out.push_back((int)best);
    }
    return out;
}
