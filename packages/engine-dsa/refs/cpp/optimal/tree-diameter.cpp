static int height(TreeNode* node, int& best) {
    if (!node) return 0;
    int lh = height(node->left, best), rh = height(node->right, best);
    best = max(best, lh + rh);
    return 1 + max(lh, rh);
}

int solve(TreeNode* tree) {
    int best = 0;
    height(tree, best);
    return best;
}
