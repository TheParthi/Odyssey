static void visitPost(TreeNode* node, vector<int>& out) {
    if (node == nullptr) return;
    visitPost(node->left, out);
    visitPost(node->right, out);
    out.push_back(node->val);
}

vector<int> solve(TreeNode* tree) {
    vector<int> out;
    visitPost(tree, out);
    return out;
}
