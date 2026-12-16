static void buildRows(int pos, int mask, int width, vector<int>& bricks, vector<int>& rows) {
    if (pos == width) {
        rows.push_back(mask);
        return;
    }
    for (int b : bricks)
        if (pos + b <= width) buildRows(pos + b, pos + b < width ? (mask | (1 << (pos + b))) : mask, width, bricks, rows);
}

static long long stackRows(int level, int below, int height, vector<int>& rows) {
    const long long MOD = 1000000007LL;
    if (level == height) return 1;
    long long ways = 0;
    for (int row : rows) if ((row & below) == 0) ways = (ways + stackRows(level + 1, row, height, rows)) % MOD;
    return ways;
}

int solve(int height, int width, vector<int>& bricks) {
    vector<int> rows;
    buildRows(0, 0, width, bricks, rows);
    return (int)stackRows(0, 0, height, rows);
}
