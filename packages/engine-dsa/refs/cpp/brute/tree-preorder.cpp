static void visitPre(TreeNode* node, vector<int>& out) {
    if (node == nullptr) return;
    out.push_back(node->val);
    visitPre(node->left, out);
    visitPre(node->right, out);
}

vector<int> solve(TreeNode* tree) {
    vector<int> out;
    visitPre(tree, out);
    return out;
}
