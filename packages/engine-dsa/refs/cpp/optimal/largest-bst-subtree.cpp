struct Info { bool ok; int size; int mn; int mx; };

static Info walk(TreeNode* node, int& best) {
    if (node == nullptr) return {true, 0, INT_MAX, INT_MIN};
    Info l = walk(node->left, best), r = walk(node->right, best);
    if (l.ok && r.ok && l.mx < node->val && node->val < r.mn) {
        int size = l.size + r.size + 1;
        best = max(best, size);
        return {true, size, min(l.mn, node->val), max(r.mx, node->val)};
    }
    return {false, 0, 0, 0};
}

int solve(TreeNode* root) {
    int best = 0;
    walk(root, best);
    return best;
}
