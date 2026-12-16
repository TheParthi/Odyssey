int solve(vector<int>& parent, vector<int>& value) {
    int n = (int)parent.size();
    vector<long long> sum(n, 0);
    for (int u = 0; u < n; u++) {
        for (int a = u; a != -1; a = parent[a]) sum[a] += value[u];
    }
    int left = 0;
    for (int u = 0; u < n; u++) {
        bool gone = false;
        for (int a = u; a != -1; a = parent[a]) {
            if (sum[a] == 0) gone = true;
        }
        if (!gone) left++;
    }
    return left;
}
