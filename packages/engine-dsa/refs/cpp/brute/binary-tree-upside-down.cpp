TreeNode* solve(TreeNode* root) {
    vector<TreeNode*> spine;
    TreeNode* node = root;
    while (node != nullptr) {
        spine.push_back(node);
        node = node->left;
    }
    int i = (int)spine.size() - 1;
    while (i > 0) {
        TreeNode* parent = spine[i - 1];
        spine[i]->left = parent->right;
        spine[i]->right = parent;
        parent->left = nullptr;
        parent->right = nullptr;
        i--;
    }
    return spine.empty() ? nullptr : spine.back();
}
