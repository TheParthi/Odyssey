int bestProfit(size_t t, int left, int c0, int d0, const vector<vector<int>>& specials) {
    if (t == specials.size()) return (left / c0) * d0;
    int a = specials[t][0], b = specials[t][1], c = specials[t][2], d = specials[t][3];
    int res = 0;
    for (int k = 0; k * b <= a && k * c <= left; k++) {
        res = max(res, k * d + bestProfit(t + 1, left - k * c, c0, d0, specials));
    }
    return res;
}

int solve(int n, int c0, int d0, vector<vector<int>>& specials) {
    return bestProfit(0, n, c0, d0, specials);
}
