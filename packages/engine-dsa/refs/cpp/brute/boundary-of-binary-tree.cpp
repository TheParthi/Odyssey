vector<int> solve(TreeNode* root) {
    vector<int> out = {root->val};
    vector<int> right;
    vector<TreeNode*> order;
    vector<TreeNode*> stack = {root};
    while (!stack.empty()) {
        TreeNode* node = stack.back();
        stack.pop_back();
        order.push_back(node);
        if (node->right != nullptr) stack.push_back(node->right);
        if (node->left != nullptr) stack.push_back(node->left);
    }
    for (size_t k = 1; k < order.size(); k++) {
        TreeNode* node = order[k];
        bool onLeft = false;
        for (TreeNode* e = root->left; e != nullptr; e = e->left != nullptr ? e->left : e->right)
            if (e == node) onLeft = true;
        bool onRight = false;
        for (TreeNode* e = root->right; e != nullptr; e = e->right != nullptr ? e->right : e->left)
            if (e == node) onRight = true;
        if (onLeft || (node->left == nullptr && node->right == nullptr)) out.push_back(node->val);
        else if (onRight) right.push_back(node->val);
    }
    out.insert(out.end(), right.rbegin(), right.rend());
    return out;
}
