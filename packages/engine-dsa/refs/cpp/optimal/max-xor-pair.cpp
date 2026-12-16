struct BitNode {
    BitNode* child[2] = {nullptr, nullptr};
};

int solve(vector<int>& nums) {
    const int BITS = 6;
    BitNode* root = new BitNode();
    for (int x : nums) {
        BitNode* node = root;
        for (int b = BITS - 1; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (!node->child[bit]) node->child[bit] = new BitNode();
            node = node->child[bit];
        }
    }
    int best = 0;
    for (int x : nums) {
        BitNode* node = root;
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
        best = max(best, xr);
    }
    return best;
}
