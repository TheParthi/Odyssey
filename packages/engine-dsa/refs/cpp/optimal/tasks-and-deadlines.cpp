int solve(vector<vector<int>>& tasks) {
    vector<vector<int>> order = tasks;
    stable_sort(order.begin(), order.end(), [](const vector<int>& p, const vector<int>& q) { return p[0] < q[0]; });
    long long time = 0, total = 0;
    for (auto& t : order) {
        time += t[0];
        total += t[1] - time;
    }
    return (int)total;
}
