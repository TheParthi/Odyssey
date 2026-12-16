static void flipSubtree(long long v, int n, vector<int>& bit) {
    if (v > n) return;
    bit[v] = 1 - bit[v];
    flipSubtree(2 * v, n, bit);
    flipSubtree(2 * v + 1, n, bit);
}

int solve(int n, vector<int>& queries) {
    vector<int> bit(n + 1, 0);
    for (int q : queries) flipSubtree(q, n, bit);
    int count = 0;
    for (int v = 1; v <= n; v++) count += bit[v];
    return count;
}
