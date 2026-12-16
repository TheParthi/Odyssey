int solve(int height, int width, vector<int>& tree, vector<int>& squirrel, vector<vector<int>>& nuts) {
    long long best = LLONG_MAX;
    int n = nuts.size();
    for (int first = 0; first < n; first++) {
        long long total = abs(squirrel[0] - nuts[first][0]) + abs(squirrel[1] - nuts[first][1]);
        total += abs(nuts[first][0] - tree[0]) + abs(nuts[first][1] - tree[1]);
        for (int j = 0; j < n; j++) if (j != first) total += 2 * (abs(nuts[j][0] - tree[0]) + abs(nuts[j][1] - tree[1]));
        best = min(best, total);
    }
    return (int)best;
}
