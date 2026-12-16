static int subtreeHeight(vector<vector<int>>& children, int v) {
    int most = 0;
    for (int c : children[v]) most = max(most, subtreeHeight(children, c) + 1);
    return most;
}

int solve(vector<vector<int>>& children) {
    int best = 0;
    for (int u = 0; u < (int)children.size(); u++) {
        int top1 = 0, top2 = 0;
        for (int c : children[u]) {
            int h = subtreeHeight(children, c) + 1;
            if (h > top1) { top2 = top1; top1 = h; }
            else if (h > top2) { top2 = h; }
        }
        best = max(best, top1 + top2);
    }
    return best;
}
