static long long downSum(TreeNode* node) {
    if (node == nullptr) return 0;
    return node->val + max(0LL, max(downSum(node->left), downSum(node->right)));
}

static void visitMax(TreeNode* node, long long& best) {
    if (node == nullptr) return;
    long long through = node->val + max(0LL, downSum(node->left)) + max(0LL, downSum(node->right));
    best = max(best, through);
    visitMax(node->left, best);
    visitMax(node->right, best);
}

int solve(TreeNode* tree) {
    long long best = LLONG_MIN;
    visitMax(tree, best);
    return (int)best;
}
