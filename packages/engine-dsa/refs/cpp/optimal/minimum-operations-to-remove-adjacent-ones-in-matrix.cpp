static bool augmentMO(int cell, vector<vector<int>>& g, int rows, int cols, vector<int>& owner, vector<bool>& seen) {
    int c = cell % cols;
    int nexts[4] = {cell + cols, cell - cols, c + 1 < cols ? cell + 1 : -1, c > 0 ? cell - 1 : -1};
    for (int next : nexts) {
        if (next < 0 || next >= rows * cols || g[next / cols][next % cols] != 1 || seen[next]) continue;
        seen[next] = true;
        if (owner[next] == -1 || augmentMO(owner[next], g, rows, cols, owner, seen)) {
            owner[next] = cell;
            return true;
        }
    }
    return false;
}

int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size();
    vector<int> owner(rows * cols, -1);
    int matched = 0;
    for (int cell = 0; cell < rows * cols; cell++) {
        int r = cell / cols, c = cell % cols;
        if (grid[r][c] == 1 && (r + c) % 2 == 0) {
            vector<bool> seen(rows * cols, false);
            if (augmentMO(cell, grid, rows, cols, owner, seen)) matched++;
        }
    }
    return matched;
}
