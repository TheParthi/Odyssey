vector<int> solve(vector<vector<int>>& matrix, vector<int>& queries) {
    int n = matrix.size();
    vector<bool> gone(n, false);
    vector<int> ans;
    for (int q : queries) {
        vector<int> alive;
        for (int v = 0; v < n; v++) if (!gone[v]) alive.push_back(v);
        vector<vector<int>> d = matrix;
        for (int m : alive) for (int i : alive) for (int j : alive)
            if (d[i][m] + d[m][j] < d[i][j]) d[i][j] = d[i][m] + d[m][j];
        int sum = 0;
        for (int i : alive) for (int j : alive) sum += d[i][j];
        ans.push_back(sum);
        gone[q] = true;
    }
    return ans;
}
