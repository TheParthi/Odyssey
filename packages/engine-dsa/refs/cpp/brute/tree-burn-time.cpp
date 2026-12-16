int solve(TreeNode* tree, int start) {
    vector<TreeNode*> all;
    queue<TreeNode*> q;
    q.push(tree);
    while (!q.empty()) {
        TreeNode* node = q.front();
        q.pop();
        all.push_back(node);
        if (node->left) q.push(node->left);
        if (node->right) q.push(node->right);
    }
    set<TreeNode*> burnt;
    for (TreeNode* n : all) if (n->val == start) burnt.insert(n);
    int time = 0;
    while (burnt.size() < all.size()) {
        set<TreeNode*> next = burnt;
        for (TreeNode* node : all) {
            if (burnt.count(node)) {
                if (node->left) next.insert(node->left);
                if (node->right) next.insert(node->right);
            } else if ((node->left && burnt.count(node->left)) || (node->right && burnt.count(node->right))) {
                next.insert(node);
            }
        }
        burnt = next;
        time++;
    }
    return time;
}
