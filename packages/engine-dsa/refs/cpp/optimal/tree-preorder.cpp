vector<int> solve(TreeNode* tree) {
    vector<int> out;
    if (!tree) return out;
    vector<TreeNode*> stack{tree};
    while (!stack.empty()) {
        TreeNode* node = stack.back();
        stack.pop_back();
        out.push_back(node->val);
        if (node->right) stack.push_back(node->right);
        if (node->left) stack.push_back(node->left);
    }
    return out;
}
