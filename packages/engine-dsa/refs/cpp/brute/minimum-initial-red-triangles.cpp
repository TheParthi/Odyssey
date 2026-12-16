vector<vector<int>> solve(int n) {
    vector<vector<int>> red;
    for (int i = 1; i <= n; i++) {
        int phase = (n - i) % 4;
        for (int j = 1; j <= 2 * i - 1; j++) {
            bool up = j % 2 == 1;
            bool pick;
            if (i == 1) pick = true;
            else if (phase == 0) pick = up;
            else if (phase == 1) pick = j == 2;
            else if (phase == 2) pick = up && j >= 3;
            else pick = j == 1;
            if (pick) red.push_back({i, j});
        }
    }
    return red;
}
