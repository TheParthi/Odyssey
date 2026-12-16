string solve(int n, int k, vector<int>& moves) {
    function<bool(int)> wins = [&](int tokens) -> bool {
        for (int i = 0; i < n; i++) {
            if (moves[i] > tokens) break;
            if (!wins(tokens - moves[i])) return true;
        }
        return false;
    };
    return wins(k) ? "First" : "Second";
}
