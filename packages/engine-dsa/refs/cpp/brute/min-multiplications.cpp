int solve(vector<int>& arr, int start, int end, int mod) {
    const int INF = INT_MAX;
    vector<int> steps(mod, INF);
    steps[start] = 0;
    bool changed = true;
    while (changed) {
        changed = false;
        for (int v = 0; v < mod; v++) {
            if (steps[v] == INF) continue;
            for (int a : arr) {
                int to = (int)(((long long)v * a) % mod);
                if (steps[v] + 1 < steps[to]) {
                    steps[to] = steps[v] + 1;
                    changed = true;
                }
            }
        }
    }
    return steps[end] == INF ? -1 : steps[end];
}
