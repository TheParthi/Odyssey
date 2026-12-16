long long solve(vector<int>& nums1, vector<int>& nums2, int k) {
    int n = nums1.size(), m = nums2.size();
    const long long NONE = LLONG_MIN;
    vector<vector<long long>> prev(n + 1, vector<long long>(m + 1, 0));
    for (int t = 1; t <= k; t++) {
        vector<vector<long long>> cur(n + 1, vector<long long>(m + 1, NONE));
        for (int i = t; i <= n; i++) {
            for (int j = t; j <= m; j++) {
                long long best = prev[i - 1][j - 1] + (long long)nums1[i - 1] * nums2[j - 1];
                if (cur[i - 1][j] != NONE && cur[i - 1][j] > best) best = cur[i - 1][j];
                if (cur[i][j - 1] != NONE && cur[i][j - 1] > best) best = cur[i][j - 1];
                cur[i][j] = best;
            }
        }
        prev = cur;
    }
    return prev[n][m];
}
