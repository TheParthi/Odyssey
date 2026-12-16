int solve(vector<int>& qualifications, vector<vector<int>>& applications) {
    int n = qualifications.size();
    int top = *max_element(qualifications.begin(), qualifications.end());
    int roots = 0;
    long long total = 0;
    for (int v = 0; v < n; v++) {
        if (qualifications[v] == top) {
            roots++;
            continue;
        }
        int cheapest = -1;
        for (auto& app : applications) {
            if (app[1] == v && (cheapest == -1 || app[2] < cheapest)) cheapest = app[2];
        }
        if (cheapest == -1) return -1;
        total += cheapest;
    }
    if (roots > 1) return -1;
    return (int) total;
}
