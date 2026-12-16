static void comb3Go(int k, int start, int left, vector<int>& picked, vector<vector<int>>& out) {
    if ((int)picked.size() == k) {
        if (left == 0) out.push_back(picked);
        return;
    }
    for (int d = start; d <= 9; d++) {
        if (d > left) break;
        picked.push_back(d);
        comb3Go(k, d + 1, left - d, picked, out);
        picked.pop_back();
    }
}

vector<vector<int>> solve(int k, int n) {
    vector<vector<int>> out;
    vector<int> picked;
    comb3Go(k, 1, n, picked, out);
    return out;
}
