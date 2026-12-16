static int findP(vector<int>& parent, int x) {
    while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x]; }
    return x;
}

int solve(vector<vector<int>>& grid) {
    int rows = grid.size(), cols = grid[0].size(), total = rows * cols, last = total - 1;
    vector<int> parent(total), order(total);
    for (int k = 0; k < total; k++) { parent[k] = k; order[k] = k; }
    stable_sort(order.begin(), order.end(), [&](int p, int q) { return grid[p / cols][p % cols] > grid[q / cols][q % cols]; });
    vector<bool> open(total, false);
    int dirs[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    for (int id : order) {
        int r = id / cols, c = id % cols;
        open[id] = true;
        for (auto& d : dirs) {
            int nr = r + d[0], nc = c + d[1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && open[nr * cols + nc]) parent[findP(parent, id)] = findP(parent, nr * cols + nc);
        }
        if (findP(parent, 0) == findP(parent, last)) return grid[r][c];
    }
    return -1;
}
