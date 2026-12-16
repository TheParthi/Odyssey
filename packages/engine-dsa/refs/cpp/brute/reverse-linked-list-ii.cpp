vector<int> solve(vector<int>& values, int left, int right) {
    int n = values.size();
    vector<int> val(values), stack;
    for (int p = 0, pos = 1; p < n; p++, pos++) if (pos >= left && pos <= right) stack.push_back(val[p]);
    for (int p = 0, pos = 1; p < n; p++, pos++) if (pos >= left && pos <= right) { val[p] = stack.back(); stack.pop_back(); }
    return val;
}
