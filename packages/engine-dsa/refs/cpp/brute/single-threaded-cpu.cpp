vector<int> solve(vector<vector<int>>& tasks) {
    int n = tasks.size();
    vector<bool> done(n, false);
    vector<int> order;
    long long time = 0;
    while ((int)order.size() < n) {
        int pick = -1;
        for (int i = 0; i < n; i++)
            if (!done[i] && tasks[i][0] <= time && (pick == -1 || tasks[i][1] < tasks[pick][1])) pick = i;
        if (pick == -1) {
            long long mn = LLONG_MAX;
            for (int i = 0; i < n; i++) if (!done[i]) mn = min(mn, (long long)tasks[i][0]);
            time = mn;
        } else {
            done[pick] = true;
            order.push_back(pick);
            time += tasks[pick][1];
        }
    }
    return order;
}
