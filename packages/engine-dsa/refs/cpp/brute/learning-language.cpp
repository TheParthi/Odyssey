int solve(int n, int m, vector<vector<int>>& languages) {
    vector<bool> visited(n, false);
    int groups = 0, silent = 0;
    for (int start = 0; start < n; start++) {
        if (languages[start].empty()) silent++;
        else if (!visited[start]) {
            groups++;
            visited[start] = true;
            vector<int> stack{start};
            while (!stack.empty()) {
                int a = stack.back(); stack.pop_back();
                for (int b = 0; b < n; b++) {
                    if (visited[b]) continue;
                    bool share = false;
                    for (int x : languages[a]) for (int y : languages[b]) if (x == y) share = true;
                    if (share) { visited[b] = true; stack.push_back(b); }
                }
            }
        }
    }
    if (groups == 0) return n;
    return silent + groups - 1;
}
