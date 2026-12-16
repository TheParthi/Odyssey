int happyGo(size_t d, int last, const vector<vector<int>>& days) {
    if (d == days.size()) return 0;
    int best = 0;
    for (int act = 0; act < 3; act++) {
        if (act == last) continue;
        best = max(best, days[d][act] + happyGo(d + 1, act, days));
    }
    return best;
}

int solve(vector<vector<int>>& days) {
    return happyGo(0, -1, days);
}
