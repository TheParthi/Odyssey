static int gain(TreeNode* node, int& best) {
    if (!node) return 0;
    int left = max(0, gain(node->left, best));
    int right = max(0, gain(node->right, best));
    best = max(best, node->val + left + right);
    return node->val + max(left, right);
}

int solve(TreeNode* tree) {
    int best = INT_MIN;
    gain(tree, best);
    return best;
}
