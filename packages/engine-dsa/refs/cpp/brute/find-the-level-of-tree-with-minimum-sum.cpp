static long long sumAtDepth(TreeNode* node, int depth) {
    if (node == nullptr) return 0;
    if (depth == 1) return node->val;
    return sumAtDepth(node->left, depth - 1) + sumAtDepth(node->right, depth - 1);
}

int solve(TreeNode* root) {
    int best = 0;
    long long bestSum = LLONG_MAX;
    int d = 1;
    long long s = sumAtDepth(root, 1);
    while (s > 0) {
        if (s < bestSum) {
            bestSum = s;
            best = d;
        }
        d++;
        s = sumAtDepth(root, d);
    }
    return best;
}
