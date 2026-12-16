vector<int> solve(vector<int>& nums, int k) {
    vector<int> keys;
    unordered_map<int, int> count;
    for (int x : nums) {
        if (!count.count(x)) keys.push_back(x);
        count[x]++;
    }
    vector<pair<int, int>> h;
    auto push = [&](pair<int, int> x) {
        h.push_back(x);
        for (int i = h.size() - 1; i > 0 && h[i].first < h[(i - 1) >> 1].first; i = (i - 1) >> 1) swap(h[i], h[(i - 1) >> 1]);
    };
    auto pop = [&]() {
        auto last = h.back();
        h.pop_back();
        if (h.empty()) return;
        h[0] = last;
        int i = 0;
        while (true) {
            int m = i;
            for (int c = 2 * i + 1; c <= 2 * i + 2; c++) if (c < (int)h.size() && h[c].first < h[m].first) m = c;
            if (m == i) break;
            swap(h[i], h[m]);
            i = m;
        }
    };
    for (int x : keys) {
        push({count[x], x});
        if ((int)h.size() > k) pop();
    }
    vector<int> res;
    for (auto& e : h) res.push_back(e.second);
    sort(res.begin(), res.end(), [&](int p, int q) {
        if (count[p] != count[q]) return count[p] > count[q];
        return p < q;
    });
    return res;
}
