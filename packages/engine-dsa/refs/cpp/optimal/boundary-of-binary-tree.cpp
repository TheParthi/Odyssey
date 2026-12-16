static void walkBoundary(TreeNode* node, bool onLeft, bool onRight, vector<int>& out) {
    if (node == nullptr) return;
    bool leaf = node->left == nullptr && node->right == nullptr;
    if (onLeft || leaf) out.push_back(node->val);
    walkBoundary(node->left, onLeft, onRight && node->right == nullptr, out);
    walkBoundary(node->right, onLeft && node->left == nullptr, onRight, out);
    if (onRight && !leaf) out.push_back(node->val);
}

vector<int> solve(TreeNode* root) {
    vector<int> out = {root->val};
    walkBoundary(root->left, true, false, out);
    walkBoundary(root->right, false, true, out);
    return out;
}
