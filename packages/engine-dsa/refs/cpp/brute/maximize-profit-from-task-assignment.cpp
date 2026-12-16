int solve(vector<int>& workers, vector<vector<int>>& tasks) {
    int m = tasks.size();
    vector<bool> used(m, false);
    long long total = 0;
    for (int w : workers) {
        int pick = -1;
        for (int t = 0; t < m; t++) {
            if (!used[t] && tasks[t][0] == w && (pick == -1 || tasks[t][1] > tasks[pick][1])) pick = t;
        }
        if (pick != -1) {
            used[pick] = true;
            total += tasks[pick][1];
        }
    }
    int extra = 0;
    for (int t = 0; t < m; t++) {
        if (!used[t] && tasks[t][1] > extra) extra = tasks[t][1];
    }
    return (int)(total + extra);
}
