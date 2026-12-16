static void visitRange(TreeNode* node, int low, int high, int& total) {
    if (node == nullptr) return;
    if (node->val >= low && node->val <= high) total += node->val;
    visitRange(node->left, low, high, total);
    visitRange(node->right, low, high, total);
}

int solve(TreeNode* root, int low, int high) {
    int total = 0;
    visitRange(root, low, high, total);
    return total;
}
