vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    vector<int> a = nums;
    vector<int> out;
    for (auto& q : queries) {
        int type = q[0], x = q[1], y = q[2];
        if (type == 1) {
            a[x] = y;
        } else if (type == 2) {
            int acc = 0;
            for (int i = x; i <= y; i++) acc ^= a[i];
            out.push_back(acc);
        } else {
            int lo = x, hi = y;
            while (lo < hi) { swap(a[lo], a[hi]); lo++; hi--; }
        }
    }
    return out;
}
