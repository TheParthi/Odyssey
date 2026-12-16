int solve(vector<vector<int>>& grid) {
    vector<pair<int,int>> ones;
    for (int r = 0; r < (int)grid.size(); r++)
        for (int c = 0; c < (int)grid[0].size(); c++)
            if (grid[r][c] == 1) ones.push_back({r, c});
    int k = ones.size();
    vector<pair<int,int>> pairs;
    for (int i = 0; i < k; i++)
        for (int j = i + 1; j < k; j++)
            if (abs(ones[i].first - ones[j].first) + abs(ones[i].second - ones[j].second) == 1) pairs.push_back({i, j});
    int best = k;
    for (long long mask = 0; mask < (1LL << k); mask++) {
        int size = __builtin_popcountll(mask);
        if (size >= best) continue;
        bool ok = true;
        for (auto& p : pairs)
            if (!((mask >> p.first) & 1) && !((mask >> p.second) & 1)) { ok = false; break; }
        if (ok) best = size;
    }
    return best;
}
