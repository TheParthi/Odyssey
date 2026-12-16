struct MsbInfo { bool ok; long long mn, mx, sum; };

static MsbInfo msbWalk(TreeNode* node, long long& best) {
    if (node == nullptr) return {true, LLONG_MAX, LLONG_MIN, 0};
    MsbInfo l = msbWalk(node->left, best), r = msbWalk(node->right, best);
    if (l.ok && r.ok && l.mx < node->val && node->val < r.mn) {
        long long sum = l.sum + r.sum + node->val;
        best = max(best, sum);
        return {true, min(l.mn, (long long)node->val), max(r.mx, (long long)node->val), sum};
    }
    return {false, 0, 0, 0};
}

int solve(TreeNode* root) {
    long long best = 0;
    msbWalk(root, best);
    return (int)best;
}
