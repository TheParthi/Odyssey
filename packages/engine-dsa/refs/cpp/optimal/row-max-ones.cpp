int solve(vector<vector<int>>& mat) {
    int bestRow = -1, j = (int)mat[0].size() - 1;
    for (int i = 0; i < (int)mat.size(); i++) {
        while (j >= 0 && mat[i][j] == 1) { j--; bestRow = i; }
    }
    return bestRow;
}
