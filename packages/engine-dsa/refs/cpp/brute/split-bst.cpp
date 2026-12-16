static TreeNode* insertVal(TreeNode* top, int val) {
    if (top == nullptr) return new TreeNode(val);
    TreeNode* cur = top;
    while (true) {
        if (val < cur->val) {
            if (cur->left == nullptr) { cur->left = new TreeNode(val); return top; }
            cur = cur->left;
        } else {
            if (cur->right == nullptr) { cur->right = new TreeNode(val); return top; }
            cur = cur->right;
        }
    }
}

static vector<optional<int>> levels(TreeNode* top) {
    vector<optional<int>> out;
    vector<TreeNode*> queue = {top};
    for (size_t i = 0; i < queue.size(); i++) {
        TreeNode* c = queue[i];
        if (c == nullptr) { out.push_back(nullopt); continue; }
        out.push_back(c->val);
        queue.push_back(c->left);
        queue.push_back(c->right);
    }
    while (!out.empty() && !out.back().has_value()) out.pop_back();
    return out;
}

vector<vector<optional<int>>> solve(TreeNode* root, int target) {
    TreeNode* small = nullptr;
    TreeNode* big = nullptr;
    vector<TreeNode*> queue;
    if (root != nullptr) queue.push_back(root);
    for (size_t h = 0; h < queue.size(); h++) {
        TreeNode* node = queue[h];
        if (node->val <= target) small = insertVal(small, node->val);
        else big = insertVal(big, node->val);
        if (node->left) queue.push_back(node->left);
        if (node->right) queue.push_back(node->right);
    }
    return {levels(small), levels(big)};
}
