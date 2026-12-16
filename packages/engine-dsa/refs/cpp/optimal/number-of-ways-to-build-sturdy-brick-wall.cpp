static void buildBW(int pos, int mask, int width, vector<int>& bricks, vector<int>& rows) {
    if (pos == width) {
        rows.push_back(mask);
        return;
    }
    for (int b : bricks)
        if (pos + b <= width) buildBW(pos + b, pos + b < width ? (mask | (1 << (pos + b))) : mask, width, bricks, rows);
}

int solve(int height, int width, vector<int>& bricks) {
    const long long MOD = 1000000007LL;
    vector<int> rows;
    buildBW(0, 0, width, bricks, rows);
    int r = rows.size();
    vector<long long> ways(r, 1);
    for (int level = 1; level < height; level++) {
        vector<long long> next(r, 0);
        for (int a = 0; a < r; a++)
            for (int c = 0; c < r; c++)
                if ((rows[a] & rows[c]) == 0) next[c] = (next[c] + ways[a]) % MOD;
        ways = next;
    }
    long long s = 0;
    for (long long w : ways) s = (s + w) % MOD;
    return (int)s;
}
