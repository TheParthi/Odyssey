int solve(vector<vector<int>>& intervals) {
    vector<vector<int>> order = intervals;
    stable_sort(order.begin(), order.end(), [](const vector<int>& a, const vector<int>& b) { return a[1] < b[1]; });
    int kept = 0;
    long long freeFrom = LLONG_MIN;
    for (auto& iv : order) {
        if (iv[0] >= freeFrom) {
            kept++;
            freeFrom = iv[1];
        }
    }
    return (int)intervals.size() - kept;
}
