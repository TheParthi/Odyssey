int solve(TreeNode* tree, int start) {
    unordered_map<TreeNode*, TreeNode*> parent;
    TreeNode* fire = nullptr;
    vector<TreeNode*> stack = {tree};
    while (!stack.empty()) {
        TreeNode* node = stack.back(); stack.pop_back();
        if (node->val == start) fire = node;
        for (TreeNode* child : {node->left, node->right}) {
            if (child == nullptr) continue;
            parent[child] = node;
            stack.push_back(child);
        }
    }
    unordered_set<TreeNode*> burnt = {fire};
    vector<TreeNode*> front = {fire};
    int time = 0;
    while (true) {
        vector<TreeNode*> next;
        for (TreeNode* node : front) {
            TreeNode* up = parent.count(node) ? parent[node] : nullptr;
            for (TreeNode* nb : {node->left, node->right, up}) {
                if (nb == nullptr || burnt.count(nb)) continue;
                burnt.insert(nb);
                next.push_back(nb);
            }
        }
        if (next.empty()) return time;
        front = next;
        time++;
    }
}
