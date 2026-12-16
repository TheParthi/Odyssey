bool solve(vector<int>& piles) {
    int n = piles.size();
    map<pair<int, int>, bool> memo;
    function<bool(int, int)> wins = [&](int i, int r) -> bool {
        if (i == n) return false;
        auto key = make_pair(i, r);
        auto it = memo.find(key);
        if (it != memo.end()) return it->second;
        bool result = false;
        for (int t = 1; t <= r; t++) {
            bool next = t == r ? wins(i + 1, i + 1 < n ? piles[i + 1] : 0) : wins(i, r - t);
            if (!next) {
                result = true;
                break;
            }
        }
        memo[key] = result;
        return result;
    };
    return wins(0, piles[0]);
}
