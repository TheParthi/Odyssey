int solve(vector<vector<int>>& matrix) {
    int total = 0;
    for (auto& row : matrix) for (int x : row) total += x;
    return total;
}
