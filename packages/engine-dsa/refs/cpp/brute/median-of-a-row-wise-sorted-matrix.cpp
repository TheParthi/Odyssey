int solve(vector<vector<int>>& grid) {
    vector<int> all;
    for (const vector<int>& row : grid) {
        for (int v : row) {
            all.push_back(v);
        }
    }
    sort(all.begin(), all.end());
    return all[all.size() / 2];
}
