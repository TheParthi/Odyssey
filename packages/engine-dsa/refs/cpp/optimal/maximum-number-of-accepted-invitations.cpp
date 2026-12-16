static bool tryBoyInv(int i, vector<vector<int>>& g, vector<int>& match, vector<bool>& visited) {
    int n = g[0].size();
    for (int j = 0; j < n; j++) {
        if (g[i][j] == 1 && !visited[j]) {
            visited[j] = true;
            if (match[j] == -1 || tryBoyInv(match[j], g, match, visited)) {
                match[j] = i;
                return true;
            }
        }
    }
    return false;
}

int solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<int> match(n, -1);
    int count = 0;
    for (int i = 0; i < m; i++) {
        vector<bool> visited(n, false);
        if (tryBoyInv(i, grid, match, visited)) count++;
    }
    return count;
}
