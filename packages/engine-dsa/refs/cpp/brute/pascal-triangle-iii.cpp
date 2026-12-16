vector<vector<int>> solve(int n) {
    vector<vector<int>> rows;
    for (int i = 0; i < n; i++) {
        vector<int> row;
        for (int j = 0; j <= i; j++) {
            long long val = 1;
            for (int k = 0; k < j; k++) val = val * (i - k) / (k + 1);
            row.push_back((int)val);
        }
        rows.push_back(row);
    }
    return rows;
}
