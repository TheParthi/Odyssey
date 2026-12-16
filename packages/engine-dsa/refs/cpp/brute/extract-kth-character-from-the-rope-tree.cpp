static string ropeText(TreeNode* node) {
    if (node == nullptr) return "";
    if (node->len == 0) return node->val;
    return ropeText(node->left) + ropeText(node->right);
}

string solve(TreeNode* root, int k) {
    string whole = ropeText(root);
    return string(1, whole[k - 1]);
}
