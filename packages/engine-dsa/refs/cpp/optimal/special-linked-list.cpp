vector<int> solve(vector<int>& values, int val) {
    vector<int> out;
    for (int v : values) if (v < val) out.push_back(v);
    for (int v : values) if (v >= val) out.push_back(v);
    return out;
}
