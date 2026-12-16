int solve(vector<vector<int>>& matrix) {
    vector<int> all;
    for (auto& row : matrix) all.insert(all.end(), row.begin(), row.end());
    sort(all.begin(), all.end());
    return all[all.size() / 2];
}
