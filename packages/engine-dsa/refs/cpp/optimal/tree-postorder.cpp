vector<int> solve(TreeNode* tree) {
    vector<int> out;
    vector<TreeNode*> stack;
    TreeNode* node = tree;
    TreeNode* last = nullptr;
    while (node || !stack.empty()) {
        if (node) {
            stack.push_back(node);
            node = node->left;
        } else {
            TreeNode* top = stack.back();
            if (top->right && top->right != last) {
                node = top->right;
            } else {
                out.push_back(top->val);
                last = top;
                stack.pop_back();
            }
        }
    }
    return out;
}
