static bool okRange(TreeNode* node, long long lo, long long hi) {
    if (node == nullptr) return true;
    if (node->val <= lo || node->val >= hi) return false;
    return okRange(node->left, lo, node->val) && okRange(node->right, node->val, hi);
}

bool solve(TreeNode* tree) {
    return okRange(tree, LLONG_MIN, LLONG_MAX);
}
