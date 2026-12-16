static int rangeSum(TreeNode* node, int low, int high) {
    if (node == nullptr) return 0;
    if (node->val < low) return rangeSum(node->right, low, high);
    if (node->val > high) return rangeSum(node->left, low, high);
    return node->val + rangeSum(node->left, low, high) + rangeSum(node->right, low, high);
}

int solve(TreeNode* root, int low, int high) {
    return rangeSum(root, low, high);
}
