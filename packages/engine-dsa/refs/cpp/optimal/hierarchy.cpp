int solve(vector<int>& qualifications, vector<vector<int>>& applications) {
    int n = qualifications.size();
    vector<int> best(n, -1);
    for (auto& ap : applications) {
        int worker = ap[1], cost = ap[2];
        if (best[worker] == -1 || cost < best[worker]) best[worker] = cost;
    }
    int top = *max_element(qualifications.begin(), qualifications.end());
    int roots = 0;
    long long total = 0;
    for (int v = 0; v < n; v++) {
        if (qualifications[v] == top) roots++;
        else if (best[v] == -1) return -1;
        else total += best[v];
    }
    if (roots > 1) return -1;
    return (int)total;
}
