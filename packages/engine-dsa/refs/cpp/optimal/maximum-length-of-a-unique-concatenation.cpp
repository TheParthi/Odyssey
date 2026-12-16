static int uniqDfs(const vector<int>& masks, const vector<int>& lens, size_t i, int used, int len) {
    if (i == masks.size()) return len;
    int best = uniqDfs(masks, lens, i + 1, used, len);
    if ((used & masks[i]) == 0) best = max(best, uniqDfs(masks, lens, i + 1, used | masks[i], len + lens[i]));
    return best;
}

int solve(vector<string>& arr) {
    vector<int> masks, lens;
    for (auto& w : arr) {
        int m = 0;
        bool ok = true;
        for (char ch : w) {
            int bit = 1 << (ch - 'a');
            if (m & bit) ok = false;
            m |= bit;
        }
        if (ok) { masks.push_back(m); lens.push_back(w.size()); }
    }
    return uniqDfs(masks, lens, 0, 0, 0);
}
