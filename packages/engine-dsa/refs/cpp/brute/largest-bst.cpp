static bool isBstRange(TreeNode* node, long long lo, long long hi) {
    if (!node) return true;
    if (node->val <= lo || node->val >= hi) return false;
    return isBstRange(node->left, lo, node->val) && isBstRange(node->right, node->val, hi);
}

static int sizeOf(TreeNode* node) {
    return node ? 1 + sizeOf(node->left) + sizeOf(node->right) : 0;
}

static void visitLB(TreeNode* node, int& best) {
    if (!node) return;
    if (isBstRange(node, LLONG_MIN, LLONG_MAX)) best = max(best, sizeOf(node));
    visitLB(node->left, best);
    visitLB(node->right, best);
}

int solve(TreeNode* tree) {
    int best = 0;
    visitLB(tree, best);
    return best;
}
