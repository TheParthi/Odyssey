vector<int> solve(vector<vector<int>>& arr) {
    vector<int> all;
    for (auto& row : arr) for (int v : row) all.push_back(v);
    sort(all.begin(), all.end());
    return all;
}
