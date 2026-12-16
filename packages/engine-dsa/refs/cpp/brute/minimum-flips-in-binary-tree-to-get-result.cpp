static void collectLeaves(TreeNode* node, vector<TreeNode*>& leaves, unordered_map<TreeNode*, int>& slot) {
    if (node == nullptr) return;
    if (node->val <= 1) { slot[node] = leaves.size(); leaves.push_back(node); }
    collectLeaves(node->left, leaves, slot);
    collectLeaves(node->right, leaves, slot);
}

static bool evaluateTree(TreeNode* node, long long mask, unordered_map<TreeNode*, int>& slot) {
    if (node->val <= 1) return (node->val ^ (int)((mask >> slot[node]) & 1)) == 1;
    if (node->val == 5) return !evaluateTree(node->left == nullptr ? node->right : node->left, mask, slot);
    bool a = evaluateTree(node->left, mask, slot);
    bool b = evaluateTree(node->right, mask, slot);
    if (node->val == 2) return a || b;
    if (node->val == 3) return a && b;
    return a != b;
}

int solve(TreeNode* root, bool result) {
    vector<TreeNode*> leaves;
    unordered_map<TreeNode*, int> slot;
    collectLeaves(root, leaves, slot);
    int best = INT_MAX;
    for (long long mask = 0; mask < (1LL << leaves.size()); mask++) {
        int flips = 0;
        for (long long rest = mask; rest > 0; rest &= rest - 1) flips++;
        if (evaluateTree(root, mask, slot) == result && flips < best) best = flips;
    }
    return best;
}
