vector<int> solve(TreeNode* tree) {
    vector<int> out;
    vector<TreeNode*> stack;
    TreeNode* node = tree;
    while (node || !stack.empty()) {
        if (node) {
            stack.push_back(node);
            node = node->left;
        } else {
            node = stack.back();
            stack.pop_back();
            out.push_back(node->val);
            node = node->right;
        }
    }
    return out;
}
