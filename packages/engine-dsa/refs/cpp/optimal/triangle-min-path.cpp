int solve(vector<vector<int>>& triangle) {
    vector<int> row = triangle.back();
    for (int r = (int)triangle.size() - 2; r >= 0; r--) {
        for (int c = 0; c <= r; c++) {
            row[c] = triangle[r][c] + min(row[c], row[c + 1]);
        }
    }
    return row[0];
}
