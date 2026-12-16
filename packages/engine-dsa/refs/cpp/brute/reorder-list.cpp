vector<int> solve(vector<int>& values) {
    int n = values.size();
    if (n == 0) return {};
    vector<int> next(n), nodes;
    for (int i = 0; i < n; i++) next[i] = i + 1 < n ? i + 1 : -1;
    for (int p = 0; p != -1; p = next[p]) nodes.push_back(p);
    int i = 0, j = nodes.size() - 1;
    while (i < j) {
        next[nodes[i]] = nodes[j];
        i++;
        if (i == j) break;
        next[nodes[j]] = nodes[i];
        j--;
    }
    next[nodes[i]] = -1;
    vector<int> out;
    for (int q = 0; q != -1; q = next[q]) out.push_back(values[q]);
    return out;
}
