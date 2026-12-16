optional<int> solve(TreeNode* root, int p) {
    optional<int> succ = nullopt;
    TreeNode* node = root;
    while (node != nullptr) {
        if (p < node->val) { succ = node->val; node = node->left; }
        else node = node->right;
    }
    return succ;
}
