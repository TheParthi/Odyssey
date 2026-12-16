vector<vector<int>> solve(vector<vector<int>>& intervals) {
    vector<vector<int>> list;
    for (auto& p : intervals) list.push_back({p[0], p[1]});
    bool merged = true;
    while (merged) {
        merged = false;
        for (int i = 0; i < (int)list.size() && !merged; i++)
            for (int j = i + 1; j < (int)list.size() && !merged; j++)
                if (list[i][0] <= list[j][1] && list[j][0] <= list[i][1]) {
                    list[i] = {min(list[i][0], list[j][0]), max(list[i][1], list[j][1])};
                    list.erase(list.begin() + j);
                    merged = true;
                }
    }
    stable_sort(list.begin(), list.end(), [](const vector<int>& x, const vector<int>& y) { return x[0] < y[0]; });
    return list;
}
