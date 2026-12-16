double solve(vector<int>& quality, vector<int>& wage, int k) {
    double best = INFINITY;
    function<void(int, int, long long, double)> pick = [&](int start, int count, long long sumQ, double ratio) {
        if (count == k) { best = min(best, ratio * sumQ); return; }
        for (int i = start; i < (int)quality.size(); i++)
            pick(i + 1, count + 1, sumQ + quality[i], max(ratio, (double)wage[i] / quality[i]));
    };
    pick(0, 0, 0, 0);
    return best;
}
