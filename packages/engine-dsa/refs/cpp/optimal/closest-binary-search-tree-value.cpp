int solve(TreeNode* root, double target) {
    int best = root->val;
    TreeNode* node = root;
    while (node != nullptr) {
        double d = fabs(node->val - target), bd = fabs(best - target);
        if (d < bd || (d == bd && node->val < best)) best = node->val;
        node = target < node->val ? node->left : node->right;
    }
    return best;
}
