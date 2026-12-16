int solve(vector<int>& team, int dist) {
    int n = team.size();
    vector<bool> taken(n, false);
    int count = 0;
    for (int i = 0; i < n; i++) {
        if (team[i] == 1) {
            int from = max(0, i - dist);
            int to = min(n - 1, i + dist);
            for (int j = from; j <= to; j++) {
                if (team[j] == 0 && !taken[j]) {
                    taken[j] = true;
                    count++;
                    break;
                }
            }
        }
    }
    return count;
}
