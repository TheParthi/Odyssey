vector<int> solve(TreeNode* tree) {
    vector<int> out;
    if (tree == nullptr) return out;
    vector<TreeNode*> s1{tree}, s2;
    while (!s1.empty()) {
        TreeNode* node = s1.back();
        s1.pop_back();
        s2.push_back(node);
        if (node->left) s1.push_back(node->left);
        if (node->right) s1.push_back(node->right);
    }
    while (!s2.empty()) {
        out.push_back(s2.back()->val);
        s2.pop_back();
    }
    return out;
}
