static long long sumUp(TreeNode* node, long long& best, int& bestId, int& bestVal) {
    if (node == nullptr) return 0;
    long long here = node->val + sumUp(node->left, best, bestId, bestVal) + sumUp(node->right, best, bestId, bestVal);
    if (here > best || (here == best && node->id < bestId)) { best = here; bestId = node->id; bestVal = node->val; }
    return here;
}

vector<int> solve(TreeNode* root) {
    long long best = LLONG_MIN;
    int bestId = -1, bestVal = 0;
    sumUp(root, best, bestId, bestVal);
    return {bestVal, (int)best};
}
