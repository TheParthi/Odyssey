static int ctiaNext(int x, int bit) { return (x + 1) % 2 == bit ? x + 1 : x + 2; }

int solve(vector<int>& nums1, vector<int>& nums2) {
    int m = nums1.size(), n = nums2.size();
    vector<vector<int>> f(m + 1, vector<int>(n + 1, 0));
    for (int i = 0; i <= m; i++)
        for (int j = 0; j <= n; j++) {
            if (i == 0 && j == 0) continue;
            if (j == 0) f[i][j] = ctiaNext(f[i - 1][j], nums1[i - 1]);
            else if (i == 0) f[i][j] = ctiaNext(f[i][j - 1], nums2[j - 1]);
            else f[i][j] = min(ctiaNext(f[i - 1][j], nums1[i - 1]), ctiaNext(f[i][j - 1], nums2[j - 1]));
        }
    return f[m][n];
}
