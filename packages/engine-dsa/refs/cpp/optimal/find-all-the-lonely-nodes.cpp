static void walkLonely(TreeNode* node, vector<int>& lonely) {
    if (node == nullptr) return;
    if (node->left != nullptr && node->right == nullptr) lonely.push_back(node->left->val);
    if (node->right != nullptr && node->left == nullptr) lonely.push_back(node->right->val);
    walkLonely(node->left, lonely);
    walkLonely(node->right, lonely);
}

vector<int> solve(TreeNode* root) {
    vector<int> lonely;
    walkLonely(root, lonely);
    return lonely;
}
