int solve(vector<int>& heights) {
    int n = heights.size();
    vector<bool> used(n, false);
    function<long long(long long, int)> tour = [&](long long from, int left) -> long long {
        if (left == 0) return 0;
        long long best = 0;
        for (int i = 0; i < n; i++) {
            if (used[i]) continue;
            used[i] = true;
            long long gain = (from - heights[i]) * (from - heights[i]) + tour(heights[i], left - 1);
            used[i] = false;
            best = max(best, gain);
        }
        return best;
    };
    return (int)tour(0, n);
}
