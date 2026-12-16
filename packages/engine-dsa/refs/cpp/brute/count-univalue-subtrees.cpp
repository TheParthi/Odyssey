static bool sameVal(TreeNode* node, int v) {
    if (node == nullptr) return true;
    return node->val == v && sameVal(node->left, v) && sameVal(node->right, v);
}

int solve(TreeNode* root) {
    int count = 0;
    vector<TreeNode*> stack;
    if (root != nullptr) stack.push_back(root);
    while (!stack.empty()) {
        TreeNode* node = stack.back();
        stack.pop_back();
        if (sameVal(node, node->val)) count++;
        if (node->left != nullptr) stack.push_back(node->left);
        if (node->right != nullptr) stack.push_back(node->right);
    }
    return count;
}
