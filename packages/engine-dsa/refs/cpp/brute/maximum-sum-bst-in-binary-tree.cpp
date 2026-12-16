bool isBst(TreeNode* node, long long lo, long long hi) {
    if (node == nullptr) return true;
    if (node->val <= lo || node->val >= hi) return false;
    return isBst(node->left, lo, node->val) && isBst(node->right, node->val, hi);
}

int total(TreeNode* node) {
    if (node == nullptr) return 0;
    return node->val + total(node->left) + total(node->right);
}

int solve(TreeNode* root) {
    int best = 0;
    function<void(TreeNode*)> visit = [&](TreeNode* node) {
        if (node == nullptr) return;
        if (isBst(node, LLONG_MIN, LLONG_MAX)) best = max(best, total(node));
        visit(node->left);
        visit(node->right);
    };
    visit(root);
    return best;
}
