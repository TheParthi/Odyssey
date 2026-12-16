int solve(vector<vector<int>>& contracts) {
    vector<vector<int>> jobs(contracts);
    stable_sort(jobs.begin(), jobs.end(), [](const vector<int>& a, const vector<int>& b) { return a[0] < b[0]; });
    function<long long(size_t, long long)> best = [&](size_t i, long long free) -> long long {
        if (i == jobs.size()) return 0;
        long long skip = best(i + 1, free);
        long long take = 0;
        if (jobs[i][0] >= free) take = jobs[i][2] + best(i + 1, (long long)jobs[i][1] + 1);
        return max(skip, take);
    };
    return (int)best(0, 1);
}
