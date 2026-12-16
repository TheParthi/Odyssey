vector<int> solve(vector<int>& values, int pos) {
    int at = pos - 1;
    vector<int> out;
    out.push_back(values[at]);
    for (int p = at - 1; p >= 0; p--) {
        out.insert(out.begin(), values[p]);
    }
    for (int q = at + 1; q < (int)values.size(); q++) {
        out.push_back(values[q]);
    }
    return out;
}
