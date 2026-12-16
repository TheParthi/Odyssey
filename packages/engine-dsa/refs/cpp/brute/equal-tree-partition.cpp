static long long totalOf(TreeNode* node) {
    if (node == nullptr) return 0;
    return node->val + totalOf(node->left) + totalOf(node->right);
}

static bool tryCut(TreeNode* node, TreeNode* root, long long whole) {
    if (node == nullptr) return false;
    long long part = totalOf(node);
    if (node != root && 2 * part == whole) return true;
    return tryCut(node->left, root, whole) || tryCut(node->right, root, whole);
}

bool solve(TreeNode* root) {
    long long whole = totalOf(root);
    return tryCut(root, root, whole);
}
