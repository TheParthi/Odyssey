static void visitMI(TreeNode* node, vector<int>& out) {
    if (!node) return;
    visitMI(node->left, out);
    out.push_back(node->val);
    visitMI(node->right, out);
}

vector<int> solve(TreeNode* tree) {
    vector<int> out;
    visitMI(tree, out);
    return out;
}
