int solve(vector<int>& jobs, vector<int>& workers) {
    vector<int> a = jobs, b = workers;
    sort(a.begin(), a.end());
    sort(b.begin(), b.end());
    int days = 0;
    for (size_t i = 0; i < a.size(); i++) days = max(days, (int)(((long long)a[i] + b[i] - 1) / b[i]));
    return days;
}
