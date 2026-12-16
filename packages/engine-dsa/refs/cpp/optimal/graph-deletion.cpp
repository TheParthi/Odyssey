vector<int> solve(vector<vector<int>>& matrix, vector<int>& queries) {
    int n = matrix.size();
    vector<vector<int>> d = matrix;
    vector<int> added, ans(n, 0);
    for (int s = n - 1; s >= 0; s--) {
        int m = queries[s];
        added.push_back(m);
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (d[i][m] + d[m][j] < d[i][j]) d[i][j] = d[i][m] + d[m][j];
        int sum = 0;
        for (int i : added) for (int j : added) sum += d[i][j];
        ans[s] = sum;
    }
    return ans;
}
