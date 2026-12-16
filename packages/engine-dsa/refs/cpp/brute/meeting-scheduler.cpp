vector<int> solve(vector<vector<int>>& slots1, vector<vector<int>>& slots2, int duration) {
    long long best = -1;
    for (auto& a : slots1)
        for (auto& b : slots2) {
            int lo = max(a[0], b[0]), hi = min(a[1], b[1]);
            if ((long long)hi - lo >= duration && (best == -1 || lo < best)) best = lo;
        }
    if (best == -1) return {};
    return {(int)best, (int)(best + duration)};
}
