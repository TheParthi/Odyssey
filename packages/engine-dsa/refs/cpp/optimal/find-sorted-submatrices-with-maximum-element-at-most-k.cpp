int solve(vector<vector<int>>& grid, int k) {
    int m = grid.size(), n = grid[0].size();
    vector<vector<int>> run(m, vector<int>(n, 0));
    for (int i = 0; i < m; i++)
        for (int j = n - 1; j >= 0; j--) {
            if (grid[i][j] > k) run[i][j] = 0;
            else if (j + 1 < n && grid[i][j] >= grid[i][j + 1]) run[i][j] = run[i][j + 1] + 1;
            else run[i][j] = 1;
        }
    long long total = 0;
    for (int j = 0; j < n; j++) {
        vector<int> st;
        vector<long long> acc;
        for (int i = 0; i < m; i++) {
            while (!st.empty() && run[st.back()][j] >= run[i][j]) { st.pop_back(); acc.pop_back(); }
            long long cur = st.empty() ? (long long)run[i][j] * (i + 1) : acc.back() + (long long)run[i][j] * (i - st.back());
            st.push_back(i); acc.push_back(cur);
            total += cur;
        }
    }
    return (int)total;
}
