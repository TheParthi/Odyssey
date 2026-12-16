int solve(vector<vector<int>>& matrix, int k) {
    vector<int> all;
    for (auto& row : matrix) for (int x : row) all.push_back(x);
    sort(all.begin(), all.end());
    return all[k - 1];
}
