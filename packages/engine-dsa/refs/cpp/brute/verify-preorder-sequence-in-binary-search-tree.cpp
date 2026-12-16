bool solve(vector<int>& preorder) {
    vector<pair<int, int>> todo{{0, (int)preorder.size()}};
    while (!todo.empty()) {
        auto [lo, hi] = todo.back(); todo.pop_back();
        if (lo >= hi) continue;
        int root = preorder[lo];
        int j = lo + 1;
        while (j < hi && preorder[j] < root) j++;
        for (int k = j; k < hi; k++) if (preorder[k] < root) return false;
        todo.push_back({j, hi});
        todo.push_back({lo + 1, j});
    }
    return true;
}
