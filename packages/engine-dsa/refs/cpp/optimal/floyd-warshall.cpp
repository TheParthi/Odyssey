vector<vector<int>> solve(vector<vector<int>>& matrix) {
    int n = matrix.size();
    const long long INF = LLONG_MAX / 4;
    vector<vector<long long>> d(n, vector<long long>(n));
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            d[i][j] = matrix[i][j] == -1 ? INF : matrix[i][j];
    for (int k = 0; k < n; k++)
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (d[i][k] + d[k][j] < d[i][j]) d[i][j] = d[i][k] + d[k][j];
    vector<vector<int>> out(n, vector<int>(n));
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            out[i][j] = d[i][j] >= INF ? -1 : (int)d[i][j];
    return out;
}
