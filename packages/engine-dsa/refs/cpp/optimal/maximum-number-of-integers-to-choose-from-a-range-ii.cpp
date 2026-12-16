int solve(vector<int>& banned, int n, int maxSum) {
    set<int> st(banned.begin(), banned.end());
    vector<long long> b;
    b.push_back(0);
    for (int x : st) b.push_back(x);
    b.push_back((long long)n + 1);
    long long budget = maxSum, count = 0;
    for (size_t g = 1; g < b.size(); g++) {
        long long from = b[g - 1] + 1, to = b[g] - 1;
        if (from > to) continue;
        long long lo = 0, hi = to - from + 1;
        while (lo < hi) {
            long long mid = (lo + hi + 1) / 2;
            long long cost = (from + from + mid - 1) * mid / 2;
            if (cost <= budget) lo = mid; else hi = mid - 1;
        }
        count += lo;
        budget -= (from + from + lo - 1) * lo / 2;
        if (lo < to - from + 1) break;
    }
    return (int)count;
}
