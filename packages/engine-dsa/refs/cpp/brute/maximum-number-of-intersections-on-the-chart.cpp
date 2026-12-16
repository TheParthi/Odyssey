int solve(vector<int>& y) {
    int best = 0;
    for (int v : y) {
        for (long long h = 2LL * v; h <= 2LL * v + 1; h++) {
            int hits = 0;
            for (size_t i = 0; i < y.size(); i++) if (2LL * y[i] == h) hits++;
            for (size_t i = 0; i + 1 < y.size(); i++) {
                long long lo = 2LL * min(y[i], y[i + 1]);
                long long hi = 2LL * max(y[i], y[i + 1]);
                if (lo < h && h < hi) hits++;
            }
            if (hits > best) best = hits;
        }
    }
    return best;
}
