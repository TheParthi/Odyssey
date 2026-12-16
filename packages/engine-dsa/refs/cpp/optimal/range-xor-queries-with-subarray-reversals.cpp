struct Treap {
    vector<int> val, pri, lc, rc, sz, agg, flip;
    void pull(int t) {
        sz[t] = sz[lc[t]] + sz[rc[t]] + 1;
        agg[t] = agg[lc[t]] ^ val[t] ^ agg[rc[t]];
    }
    void push(int t) {
        if (flip[t] == 1) {
            swap(lc[t], rc[t]);
            flip[lc[t]] ^= 1; flip[rc[t]] ^= 1; flip[t] = 0;
        }
    }
    pair<int, int> split(int t, int k) {
        if (t == 0) return {0, 0};
        push(t);
        if (sz[lc[t]] >= k) {
            auto p = split(lc[t], k);
            lc[t] = p.second; pull(t);
            return {p.first, t};
        }
        auto p = split(rc[t], k - sz[lc[t]] - 1);
        rc[t] = p.first; pull(t);
        return {t, p.second};
    }
    int merge(int a, int b) {
        if (a == 0 || b == 0) return a + b;
        if (pri[a] > pri[b]) { push(a); rc[a] = merge(rc[a], b); pull(a); return a; }
        push(b); lc[b] = merge(a, lc[b]); pull(b); return b;
    }
};

vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    int n = nums.size();
    Treap T;
    T.val.assign(n + 1, 0); T.pri.assign(n + 1, -1); T.lc.assign(n + 1, 0); T.rc.assign(n + 1, 0);
    T.sz.assign(n + 1, 0); T.agg.assign(n + 1, 0); T.flip.assign(n + 1, 0);
    for (int t = 1; t <= n; t++) { T.val[t] = T.agg[t] = nums[t - 1]; T.sz[t] = 1; T.pri[t] = (t * 37 + 11) % 101; }
    int root = 0;
    for (int i = 1; i <= n; i++) root = T.merge(root, i);
    vector<int> out;
    for (auto& q : queries) {
        int type = q[0], x = q[1], y = q[2];
        int last = type == 1 ? x : y;
        auto parts = T.split(root, x);
        auto rest = T.split(parts.second, last - x + 1);
        int mid = rest.first;
        if (type == 1) { T.val[mid] = y; T.pull(mid); }
        else if (type == 2) out.push_back(T.agg[mid]);
        else T.flip[mid] ^= 1;
        root = T.merge(parts.first, T.merge(mid, rest.second));
    }
    return out;
}
