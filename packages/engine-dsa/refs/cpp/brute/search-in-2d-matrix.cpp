bool solve(vector<vector<int>>& matrix, int x) {
    unordered_set<int> seen;
    for (auto& row : matrix)
        for (int v : row) seen.insert(v);
    return seen.count(x) > 0;
}
