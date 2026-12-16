bool solve(vector<vector<int>>& mat, int target) {
    for (auto& row : mat)
        for (int x : row)
            if (x == target) return true;
    return false;
}
