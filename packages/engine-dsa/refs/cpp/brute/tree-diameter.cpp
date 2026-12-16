static int heightOf(TreeNode* node) {
    if (node == nullptr) return 0;
    return 1 + max(heightOf(node->left), heightOf(node->right));
}

static void visitDia(TreeNode* node, int& best) {
    if (node == nullptr) return;
    best = max(best, heightOf(node->left) + heightOf(node->right));
    visitDia(node->left, best);
    visitDia(node->right, best);
}

int solve(TreeNode* tree) {
    int best = 0;
    visitDia(tree, best);
    return best;
}
