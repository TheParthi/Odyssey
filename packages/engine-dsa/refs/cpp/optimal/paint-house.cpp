int solve(vector<vector<int>>& costs) {
    int r = costs[0][0], g = costs[0][1], b = costs[0][2];
    for (size_t i = 1; i < costs.size(); i++) {
        int nr = costs[i][0] + min(g, b);
        int ng = costs[i][1] + min(r, b);
        int nb = costs[i][2] + min(r, g);
        r = nr;
        g = ng;
        b = nb;
    }
    return min(r, min(g, b));
}
