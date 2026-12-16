static long long totalOf(TreeNode* node) {
    if (node == nullptr) return 0;
    return node->val + totalOf(node->left) + totalOf(node->right);
}

static void visitAll(TreeNode* node, int& count) {
    if (node == nullptr) return;
    long long below = totalOf(node->left) + totalOf(node->right);
    if (below == node->val) count++;
    visitAll(node->left, count);
    visitAll(node->right, count);
}

int solve(TreeNode* root) {
    int count = 0;
    visitAll(root, count);
    return count;
}
