static void walkSpecial(TreeNode* node, int depth, const unordered_set<TreeNode*>& leaves, int& height) {
    height = max(height, depth);
    if (leaves.count(node)) return;
    if (node->left != nullptr) walkSpecial(node->left, depth + 1, leaves, height);
    if (node->right != nullptr) walkSpecial(node->right, depth + 1, leaves, height);
}

int solve(TreeNode* root) {
    unordered_set<TreeNode*> leaves, seen;
    vector<TreeNode*> stack{root};
    while (!stack.empty()) {
        TreeNode* node = stack.back();
        stack.pop_back();
        if (seen.count(node)) continue;
        seen.insert(node);
        if (node->left != nullptr && node->right != nullptr && node->left->right == node && node->right->left == node) leaves.insert(node);
        if (node->left != nullptr) stack.push_back(node->left);
        if (node->right != nullptr) stack.push_back(node->right);
    }
    int height = 0;
    walkSpecial(root, 0, leaves, height);
    return height;
}
