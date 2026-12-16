vector<int> solve(vector<vector<int>>& queries) {
    vector<int> out;
    for (auto& q : queries) {
        int m = q[0], n = q[1];
        long long value = n + 1;
        if (m == 1) value = n + 2;
        else if (m == 2) value = 2LL * n + 3;
        else if (m == 3) value = (1LL << (n + 3)) - 3;
        out.push_back((int)value);
    }
    return out;
}
