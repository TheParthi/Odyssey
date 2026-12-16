static pair<long long, long long> avgDfs(TreeNode* node, double& best) {
    if (node == nullptr) return {0, 0};
    auto left = avgDfs(node->left, best);
    auto right = avgDfs(node->right, best);
    long long sum = left.first + right.first + node->val;
    long long count = left.second + right.second + 1;
    best = max(best, (double)sum / (double)count);
    return {sum, count};
}

double solve(TreeNode* root) {
    double best = 0;
    avgDfs(root, best);
    return best;
}
