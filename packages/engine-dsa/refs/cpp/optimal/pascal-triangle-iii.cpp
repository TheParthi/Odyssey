vector<vector<int>> solve(int n) {
    vector<vector<int>> rows;
    for (int i = 0; i < n; i++) {
        vector<int> row = {1};
        for (int j = 1; j < i; j++) row.push_back(rows[i - 1][j - 1] + rows[i - 1][j]);
        if (i > 0) row.push_back(1);
        rows.push_back(row);
    }
    return rows;
}
