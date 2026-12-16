vector<vector<int>> solve(vector<vector<int>>& pairs) {
    int m = pairs.size();
    vector<int> order(m);
    for (int i = 0; i < m; i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int x, int y) { return pairs[x] < pairs[y]; });
    vector<bool> used(m, false);
    vector<vector<int>> route;
    function<bool(int)> place = [&](int last) -> bool {
        if ((int)route.size() == m) return true;
        for (int i : order) {
            if (used[i]) continue;
            if (last != -1 && pairs[i][0] != last) continue;
            used[i] = true;
            route.push_back(pairs[i]);
            if (place(pairs[i][1])) return true;
            route.pop_back();
            used[i] = false;
        }
        return false;
    };
    place(-1);
    return route;
}
