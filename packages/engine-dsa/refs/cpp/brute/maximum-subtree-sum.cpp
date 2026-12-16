static long long totalOf(TreeNode* node) {
    if (node == nullptr) return 0;
    return node->val + totalOf(node->left) + totalOf(node->right);
}

vector<int> solve(TreeNode* root) {
    long long best = LLONG_MIN;
    int bestVal = 0;
    vector<TreeNode*> queue{root};
    size_t head = 0;
    while (head < queue.size()) {
        TreeNode* node = queue[head++];
        long long sum = totalOf(node);
        if (sum > best) { best = sum; bestVal = node->val; }
        if (node->left) queue.push_back(node->left);
        if (node->right) queue.push_back(node->right);
    }
    return {bestVal, (int)best};
}
