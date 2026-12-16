vector<vector<int>> solve(int n) {
    vector<vector<int>> red = {{1, 1}};
    int k = 0;
    for (int i = n; i > 1; i--) {
        if (k == 0) {
            for (int j = 1; j < 2 * i; j += 2) red.push_back({i, j});
        } else if (k == 1) {
            red.push_back({i, 2});
        } else if (k == 2) {
            for (int j = 3; j < 2 * i; j += 2) red.push_back({i, j});
        } else {
            red.push_back({i, 1});
        }
        k = (k + 1) % 4;
    }
    return red;
}
