int solve(vector<vector<int>>& contracts) {
    vector<vector<int>> jobs(contracts);
    stable_sort(jobs.begin(), jobs.end(), [](const vector<int>& p, const vector<int>& q) { return p[1] < q[1]; });
    vector<long long> dp(jobs.size() + 1, 0);
    for (int k = 0; k < (int)jobs.size(); k++) {
        int lo = 0, hi = k;
        while (lo < hi) {
            int mid = (lo + hi + 1) / 2;
            if (jobs[mid - 1][1] < jobs[k][0]) lo = mid; else hi = mid - 1;
        }
        dp[k + 1] = max(dp[k], dp[lo] + jobs[k][2]);
    }
    return (int)dp[jobs.size()];
}
