static void visitMP(TreeNode* node, vector<int>& out) {
    if (!node) return;
    out.push_back(node->val);
    visitMP(node->left, out);
    visitMP(node->right, out);
}

vector<int> solve(TreeNode* tree) {
    vector<int> out;
    visitMP(tree, out);
    return out;
}
