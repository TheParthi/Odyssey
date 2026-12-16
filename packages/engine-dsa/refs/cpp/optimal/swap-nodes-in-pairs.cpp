vector<int> solve(vector<int>& values) {
    int n = values.size();
    vector<int> next(n + 1);
    for (int i = 0; i < n; i++) next[i] = i + 1 < n ? i + 1 : -1;
    next[n] = n > 0 ? 0 : -1;
    int prev = n;
    while (next[prev] != -1 && next[next[prev]] != -1) {
        int a = next[prev], b = next[a];
        next[a] = next[b];
        next[b] = a;
        next[prev] = b;
        prev = a;
    }
    vector<int> out;
    for (int q = next[n]; q != -1; q = next[q]) out.push_back(values[q]);
    return out;
}
