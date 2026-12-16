int solve(vector<vector<int>>& days) {
    int a = days[0][0], b = days[0][1], c = days[0][2];
    for (size_t d = 1; d < days.size(); d++) {
        int na = days[d][0] + max(b, c);
        int nb = days[d][1] + max(a, c);
        int nc = days[d][2] + max(a, b);
        a = na; b = nb; c = nc;
    }
    return max({a, b, c});
}
