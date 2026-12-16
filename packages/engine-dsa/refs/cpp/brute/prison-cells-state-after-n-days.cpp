vector<int> solve(vector<int>& cells, int n) {
    vector<int> cur = cells;
    for (int day = 1; day <= n; day++) {
        vector<int> next(8, 0);
        for (int i = 1; i < 7; i++) next[i] = cur[i - 1] == cur[i + 1] ? 1 : 0;
        cur = next;
    }
    return cur;
}
