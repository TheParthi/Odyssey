struct XorNode {
    XorNode* child[2] = {nullptr, nullptr};
};

vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    const int BITS = 6;
    vector<int> sorted = nums;
    sort(sorted.begin(), sorted.end());
    vector<int> order(queries.size());
    for (size_t i = 0; i < order.size(); i++) order[i] = i;
    stable_sort(order.begin(), order.end(), [&](int p, int q) { return queries[p][1] < queries[q][1]; });
    XorNode* root = new XorNode();
    vector<int> ans(queries.size(), -1);
    size_t k = 0;
    for (int q : order) {
        int x = queries[q][0], m = queries[q][1];
        while (k < sorted.size() && sorted[k] <= m) {
            XorNode* cur = root;
            for (int b = BITS - 1; b >= 0; b--) {
                int bit = (sorted[k] >> b) & 1;
                if (!cur->child[bit]) cur->child[bit] = new XorNode();
                cur = cur->child[bit];
            }
            k++;
        }
        if (k == 0) continue;
        XorNode* node = root;
        int xr = 0;
        for (int b = BITS - 1; b >= 0; b--) {
            int want = 1 - ((x >> b) & 1);
            if (node->child[want]) {
                xr |= 1 << b;
                node = node->child[want];
            } else {
                node = node->child[1 - want];
            }
        }
        ans[q] = xr;
    }
    return ans;
}
