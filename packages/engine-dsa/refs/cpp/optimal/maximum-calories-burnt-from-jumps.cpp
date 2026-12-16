int solve(vector<int>& heights) {
    vector<int> h = heights;
    sort(h.begin(), h.end());
    int lo = 0, hi = (int)h.size() - 1, at = 0, total = 0;
    bool takeHigh = true;
    while (lo <= hi) {
        int next = takeHigh ? h[hi--] : h[lo++];
        total += (at - next) * (at - next);
        at = next;
        takeHigh = !takeHigh;
    }
    return total;
}
