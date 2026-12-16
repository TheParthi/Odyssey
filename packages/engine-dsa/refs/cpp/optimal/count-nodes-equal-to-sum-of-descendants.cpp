static long long sumUp(TreeNode* node, int& count) {
    if (node == nullptr) return 0;
    long long below = sumUp(node->left, count) + sumUp(node->right, count);
    if (below == node->val) count++;
    return below + node->val;
}

int solve(TreeNode* root) {
    int count = 0;
    sumUp(root, count);
    return count;
}
