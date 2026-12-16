static int paintGo(vector<int>& cnt, int node, int lo, int hi, int a, int b) {
    if (b < lo || hi < a || cnt[node] == hi - lo + 1) return 0;
    if (a <= lo && hi <= b) {
        int add = hi - lo + 1 - cnt[node];
        cnt[node] = hi - lo + 1;
        return add;
    }
    int mid = (lo + hi) / 2;
    int got = paintGo(cnt, 2 * node, lo, mid, a, b) + paintGo(cnt, 2 * node + 1, mid + 1, hi, a, b);
    cnt[node] = cnt[2 * node] + cnt[2 * node + 1];
    return got;
}

vector<int> solve(vector<vector<int>>& paint) {
    int width = 1;
    for (auto& s : paint) width = max(width, s[1]);
    vector<int> cnt(4 * width, 0);
    vector<int> res;
    for (auto& s : paint) res.push_back(paintGo(cnt, 1, 0, width - 1, s[0], s[1] - 1));
    return res;
}
