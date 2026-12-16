static int goMVB(vector<vector<int>>& fl, vector<vector<int>>& dy, int city, int week) {
    int n = fl.size(), k = dy[0].size();
    if (week == k) return 0;
    int best = 0;
    for (int next = 0; next < n; next++)
        if (next == city || fl[city][next] == 1) best = max(best, dy[next][week] + goMVB(fl, dy, next, week + 1));
    return best;
}

int solve(vector<vector<int>>& flights, vector<vector<int>>& days) { return goMVB(flights, days, 0, 0); }
