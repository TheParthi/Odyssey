static optional<int> lcaDfs(TreeNode* node, const unordered_set<int>& targets) {
    if (node == nullptr) return nullopt;
    if (targets.count(node->val)) return node->val;
    optional<int> left = lcaDfs(node->left, targets);
    optional<int> right = lcaDfs(node->right, targets);
    if (left && right) return node->val;
    return left ? left : right;
}

int solve(TreeNode* root, vector<int>& nodes) {
    unordered_set<int> targets(nodes.begin(), nodes.end());
    return *lcaDfs(root, targets);
}
