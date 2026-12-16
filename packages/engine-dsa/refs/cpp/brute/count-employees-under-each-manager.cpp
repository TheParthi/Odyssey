vector<int> solve(int n, vector<int>& manager) {
    vector<int> count(n, 0);
    for (int v = 2; v <= n; v++) {
        int boss = manager[v - 2];
        while (boss != 0) {
            count[boss - 1]++;
            boss = boss == 1 ? 0 : manager[boss - 2];
        }
    }
    return count;
}
