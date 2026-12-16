int solve(vector<int>& y) {
    map<long long, int> diff;
    for (int i = 0; i + 1 < (int)y.size(); i++) {
        long long a = 2LL * y[i], b = 2LL * y[i + 1];
        long long lo = min(a, b), hi = max(a, b);
        if (i > 0 && a < b) lo = a + 1;
        else if (i > 0) hi = a - 1;
        diff[lo] += 1;
        diff[hi + 1] -= 1;
    }
    int run = 0, best = 0;
    for (auto& [h, v] : diff) {
        run += v;
        if (run > best) best = run;
    }
    return best;
}
