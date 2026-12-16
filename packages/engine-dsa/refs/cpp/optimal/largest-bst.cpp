struct BstInfo { bool ok; long long mn, mx; int size; };

static BstInfo info(TreeNode* node, int& best) {
    if (node == nullptr) return {true, LLONG_MAX, LLONG_MIN, 0};
    BstInfo l = info(node->left, best);
    BstInfo r = info(node->right, best);
    if (l.ok && r.ok && l.mx < node->val && node->val < r.mn) {
        int size = l.size + r.size + 1;
        best = max(best, size);
        return {true, min(l.mn, (long long)node->val), max(r.mx, (long long)node->val), size};
    }
    return {false, 0, 0, 0};
}

int solve(TreeNode* tree) {
    int best = 0;
    info(tree, best);
    return best;
}
