int solve(int n, int w, vector<int>& weights, vector<int>& values) {
    int best = 0;
    function<void(int, long long, int)> pick = [&](int i, long long load, int worth) {
        if (load > w) return;
        if (i == n) { best = max(best, worth); return; }
        pick(i + 1, load + weights[i], worth + values[i]);
        pick(i + 1, load, worth);
    };
    pick(0, 0, 0);
    return best;
}
