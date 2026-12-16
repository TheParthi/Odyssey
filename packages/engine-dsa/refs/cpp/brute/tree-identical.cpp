static void writeTree(TreeNode* node, string& out) {
    if (node == nullptr) { out += "#,"; return; }
    out += to_string(node->val) + ",";
    writeTree(node->left, out);
    writeTree(node->right, out);
}

bool solve(TreeNode* p, TreeNode* q) {
    string a, b;
    writeTree(p, a);
    writeTree(q, b);
    return a == b;
}
