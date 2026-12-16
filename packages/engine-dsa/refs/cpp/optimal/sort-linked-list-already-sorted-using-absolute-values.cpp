vector<int> solve(vector<int>& values) {
    int n = values.size();
    vector<int> out;
    for (int i = n - 1; i >= 1; i--) if (values[i] < 0) out.push_back(values[i]);
    if (n > 0) out.push_back(values[0]);
    for (int i = 1; i < n; i++) if (values[i] >= 0) out.push_back(values[i]);
    return out;
}
