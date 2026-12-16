TreeNode* solve(TreeNode* root) {
    vector<TreeNode*> nodes;
    vector<int> vals;
    vector<TreeNode*> stack;
    if (root != nullptr) stack.push_back(root);
    while (!stack.empty()) {
        TreeNode* node = stack.back(); stack.pop_back();
        nodes.push_back(node);
        vals.push_back(node->val);
        if (node->left) stack.push_back(node->left);
        if (node->right) stack.push_back(node->right);
    }
    for (size_t i = 0; i < nodes.size(); i++) {
        long long s = 0;
        for (size_t j = 0; j < vals.size(); j++) if (vals[j] >= vals[i]) s += vals[j];
        nodes[i]->val = (int)s;
    }
    return root;
}
