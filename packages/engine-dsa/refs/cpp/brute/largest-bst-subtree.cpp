static bool validBst(TreeNode* node, long long lo, long long hi) {
    if (node == nullptr) return true;
    if (node->val <= lo || node->val >= hi) return false;
    return validBst(node->left, lo, node->val) && validBst(node->right, node->val, hi);
}

static int sizeOf(TreeNode* node) {
    if (node == nullptr) return 0;
    return 1 + sizeOf(node->left) + sizeOf(node->right);
}

int solve(TreeNode* root) {
    int best = 0;
    vector<TreeNode*> stack;
    if (root != nullptr) stack.push_back(root);
    while (!stack.empty()) {
        TreeNode* node = stack.back(); stack.pop_back();
        if (validBst(node, LLONG_MIN, LLONG_MAX)) best = max(best, sizeOf(node));
        if (node->left) stack.push_back(node->left);
        if (node->right) stack.push_back(node->right);
    }
    return best;
}
