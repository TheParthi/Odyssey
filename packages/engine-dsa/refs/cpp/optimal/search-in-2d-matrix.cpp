bool solve(vector<vector<int>>& matrix, int x) {
    for (auto& row : matrix) for (int v : row) if (v == x) return true;
    return false;
}
