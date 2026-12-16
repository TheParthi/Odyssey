static void visitIn(TreeNode* node, vector<int>& out) {
    if (node == nullptr) return;
    visitIn(node->left, out);
    out.push_back(node->val);
    visitIn(node->right, out);
}

vector<int> solve(TreeNode* tree) {
    vector<int> out;
    visitIn(tree, out);
    return out;
}
