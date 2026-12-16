void pickEdges(size_t i, int count, const vector<vector<int>>& edges, vector<bool>& used, int& best) {
    if (i == edges.size()) {
        best = max(best, count);
        return;
    }
    pickEdges(i + 1, count, edges, used, best);
    int a = edges[i][0], b = edges[i][1];
    if (!used[a] && !used[b]) {
        used[a] = true;
        used[b] = true;
        pickEdges(i + 1, count + 1, edges, used, best);
        used[a] = false;
        used[b] = false;
    }
}

int solve(int n, vector<vector<int>>& edges) {
    vector<bool> used(n, false);
    int best = 0;
    pickEdges(0, 0, edges, used, best);
    return best;
}
