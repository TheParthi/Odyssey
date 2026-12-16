int solve(int n, vector<vector<int>>& edges) {
    vector<vector<bool>> joined(n, vector<bool>(n, false));
    for (auto& e : edges) {
        joined[e[0]][e[1]] = true;
        joined[e[1]][e[0]] = true;
    }
    int count = 0;
    for (int a = 0; a < n; a++)
        for (int b = a + 1; b < n; b++)
            for (int c = b + 1; c < n; c++)
                if (joined[a][b] && joined[b][c] && joined[a][c]) count++;
    return count;
}
