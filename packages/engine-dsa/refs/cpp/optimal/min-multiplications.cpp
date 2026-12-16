int solve(vector<int>& arr, int start, int end, int mod) {
    vector<int> steps(mod, -1);
    steps[start] = 0;
    queue<int> q;
    q.push(start);
    while (!q.empty()) {
        int v = q.front(); q.pop();
        if (v == end) return steps[v];
        for (int a : arr) {
            int w = (int)(((long long)v * a) % mod);
            if (steps[w] != -1) continue;
            steps[w] = steps[v] + 1;
            q.push(w);
        }
    }
    return -1;
}
