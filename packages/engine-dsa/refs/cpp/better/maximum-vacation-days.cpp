static int goMVM(vector<vector<int>>& fl, vector<vector<int>>& dy, int city, int week, vector<vector<int>>& memo) {
    int n = fl.size(), k = dy[0].size();
    if (week == k) return 0;
    if (memo[city][week] != -1) return memo[city][week];
    int best = 0;
    for (int next = 0; next < n; next++)
        if (next == city || fl[city][next] == 1) best = max(best, dy[next][week] + goMVM(fl, dy, next, week + 1, memo));
    return memo[city][week] = best;
}

int solve(vector<vector<int>>& flights, vector<vector<int>>& days) {
    vector<vector<int>> memo(flights.size(), vector<int>(days[0].size(), -1));
    return goMVM(flights, days, 0, 0, memo);
}
