static long long subtreeSum(TreeNode* node) {
    if (node == nullptr) return 0;
    return node->val + subtreeSum(node->left) + subtreeSum(node->right);
}

static long long subtreeSize(TreeNode* node) {
    if (node == nullptr) return 0;
    return 1 + subtreeSize(node->left) + subtreeSize(node->right);
}

double solve(TreeNode* root) {
    double best = 0;
    vector<TreeNode*> stack = {root};
    while (!stack.empty()) {
        TreeNode* node = stack.back();
        stack.pop_back();
        double avg = (double)subtreeSum(node) / subtreeSize(node);
        if (avg > best) best = avg;
        if (node->left != nullptr) stack.push_back(node->left);
        if (node->right != nullptr) stack.push_back(node->right);
    }
    return best;
}
