int solve(vector<vector<int>>& points) {
    vector<long long> prev(4, 0);
    for (auto& day : points) {
        vector<long long> cur(4, 0);
        for (int last = 0; last < 4; last++) {
            for (int task = 0; task < 3; task++) {
                if (task != last) cur[last] = max(cur[last], day[task] + prev[task]);
            }
        }
        prev = cur;
    }
    return (int)prev[3];
}
