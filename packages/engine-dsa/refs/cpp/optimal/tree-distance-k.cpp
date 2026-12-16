vector<int> solve(TreeNode* tree, int target, int k) {
    unordered_map<TreeNode*, TreeNode*> parent;
    TreeNode* start = nullptr;
    vector<TreeNode*> stack = {tree};
    while (!stack.empty()) {
        TreeNode* node = stack.back(); stack.pop_back();
        if (node->val == target) start = node;
        for (TreeNode* child : {node->left, node->right}) {
            if (child == nullptr) continue;
            parent[child] = node;
            stack.push_back(child);
        }
    }
    unordered_set<TreeNode*> seen = {start};
    vector<TreeNode*> level = {start};
    for (int d = 0; d < k && !level.empty(); d++) {
        vector<TreeNode*> next;
        for (TreeNode* node : level) {
            TreeNode* up = parent.count(node) ? parent[node] : nullptr;
            for (TreeNode* nb : {node->left, node->right, up}) {
                if (nb == nullptr || seen.count(nb)) continue;
                seen.insert(nb);
                next.push_back(nb);
            }
        }
        level = next;
    }
    vector<int> out;
    for (TreeNode* node : level) out.push_back(node->val);
    sort(out.begin(), out.end());
    return out;
}
