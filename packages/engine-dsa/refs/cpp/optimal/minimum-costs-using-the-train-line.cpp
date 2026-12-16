vector<int> solve(vector<int>& regular, vector<int>& express, int expressCost) {
    int n = regular.size();
    long long reg = 0, exp = expressCost;
    vector<int> costs;
    for (int i = 0; i < n; i++) {
        long long nr = min(reg, exp) + regular[i];
        long long ne = min(reg + expressCost, exp) + express[i];
        reg = nr; exp = ne;
        costs.push_back((int)min(reg, exp));
    }
    return costs;
}
