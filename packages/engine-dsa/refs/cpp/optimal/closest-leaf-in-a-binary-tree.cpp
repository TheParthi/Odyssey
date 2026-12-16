static void linkLeaf(TreeNode* node, optional<int> parentVal, unordered_map<int, TreeNode*>& byVal, unordered_map<int, optional<int>>& up) {
    if (node == nullptr) return;
    byVal[node->val] = node;
    up[node->val] = parentVal;
    linkLeaf(node->left, node->val, byVal, up);
    linkLeaf(node->right, node->val, byVal, up);
}

int solve(TreeNode* root, int k) {
    unordered_map<int, TreeNode*> byVal;
    unordered_map<int, optional<int>> up;
    linkLeaf(root, nullopt, byVal, up);
    unordered_set<int> seen = {k};
    vector<int> level = {k};
    while (!level.empty()) {
        bool any = false;
        int best = INT_MAX;
        for (int x : level) {
            TreeNode* n = byVal[x];
            if (n->left == nullptr && n->right == nullptr) { any = true; best = min(best, x); }
        }
        if (any) return best;
        vector<int> next;
        for (int v : level) {
            TreeNode* n = byVal[v];
            optional<int> ws[3] = {n->left ? optional<int>(n->left->val) : nullopt, n->right ? optional<int>(n->right->val) : nullopt, up[v]};
            for (auto& w : ws) {
                if (w && !seen.count(*w)) { seen.insert(*w); next.push_back(*w); }
            }
        }
        level = next;
    }
    return -1;
}
