int solve(int n, vector<int>& queries) {
    vector<int> odd(n + 1, 0);
    for (int q : queries) odd[q] ^= 1;
    vector<int> bit(n + 1, 0);
    int count = 0;
    for (int v = 1; v <= n; v++) {
        int above = v == 1 ? 0 : bit[v / 2];
        bit[v] = above ^ odd[v];
        count += bit[v];
    }
    return count;
}
