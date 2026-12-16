int solve(vector<vector<int>>& tasks) {
    long long best = LLONG_MIN;
    for (size_t l = 0; l < tasks.size(); l++) {
        long long time = 0;
        long long total = 0;
        for (size_t r = l; r < tasks.size(); r++) {
            time += tasks[r][0];
            total += tasks[r][1] - time;
            best = max(best, total);
        }
    }
    return (int) best;
}
