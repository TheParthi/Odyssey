vector<int> solve(vector<int>& values, int m, int n) {
    vector<int> out;
    size_t i = 0, len = values.size();
    while (i < len) {
        for (int k = 0; k < m && i < len; k++) out.push_back(values[i++]);
        i += n;
    }
    return out;
}
