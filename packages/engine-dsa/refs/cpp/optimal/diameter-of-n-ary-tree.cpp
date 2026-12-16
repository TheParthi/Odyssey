int solve(vector<vector<int>>& children) {
    int n = children.size();
    vector<int> order{0};
    for (size_t h = 0; h < order.size(); h++) for (int c : children[order[h]]) order.push_back(c);
    vector<int> height(n, 0);
    int best = 0;
    for (int i = (int)order.size() - 1; i >= 0; i--) {
        int v = order[i], t1 = 0, t2 = 0;
        for (int c : children[v]) {
            int h = height[c] + 1;
            if (h > t1) { t2 = t1; t1 = h; } else if (h > t2) t2 = h;
        }
        height[v] = t1;
        best = max(best, t1 + t2);
    }
    return best;
}
