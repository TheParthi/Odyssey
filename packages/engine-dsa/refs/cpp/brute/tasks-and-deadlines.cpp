void orderTasks(int count, long long time, long long score, const vector<vector<int>>& tasks, vector<bool>& used, long long& best) {
    int n = tasks.size();
    if (count == n) {
        best = max(best, score);
        return;
    }
    for (int i = 0; i < n; i++) {
        if (!used[i]) {
            used[i] = true;
            orderTasks(count + 1, time + tasks[i][0], score + tasks[i][1] - time - tasks[i][0], tasks, used, best);
            used[i] = false;
        }
    }
}

int solve(vector<vector<int>>& tasks) {
    vector<bool> used(tasks.size(), false);
    long long best = LLONG_MIN;
    orderTasks(0, 0, 0, tasks, used, best);
    return (int) best;
}
