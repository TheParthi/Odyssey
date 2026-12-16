int solve(vector<int>& h) {
    vector<int> best(h.size(), 0);
    for (size_t i = 1; i < h.size(); i++) {
        int cost = max(best[i - 1], abs(h[i] - h[i - 1]));
        if (i >= 2) cost = min(cost, max(best[i - 2], abs(h[i] - h[i - 2])));
        best[i] = cost;
    }
    return best[h.size() - 1];
}
