vector<int> solve(int n, vector<vector<int>>& edges, vector<vector<int>>& queries) {
    const long long INF = LLONG_MAX / 4;
    vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
    for (int i = 1; i <= n; i++) d[i][i] = 0;
    for (auto& e : edges) if (e[2] < d[e[0]][e[1]]) { d[e[0]][e[1]] = e[2]; d[e[1]][e[0]] = e[2]; }
    for (int m = 1; m <= n; m++)
        for (int i = 1; i <= n; i++)
            for (int j = 1; j <= n; j++)
                if (d[i][m] + d[m][j] < d[i][j]) d[i][j] = d[i][m] + d[m][j];
    vector<int> out;
    for (auto& q : queries) {
        long long v = d[q[0]][q[1]];
        out.push_back(v >= INF ? -1 : (int)v);
    }
    return out;
}
