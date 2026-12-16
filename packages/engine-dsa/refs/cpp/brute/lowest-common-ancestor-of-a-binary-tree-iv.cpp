static bool pathToTarget(TreeNode* node, int target, vector<int>& path) {
    if (node == nullptr) return false;
    path.push_back(node->val);
    if (node->val == target) return true;
    if (pathToTarget(node->left, target, path) || pathToTarget(node->right, target, path)) return true;
    path.pop_back();
    return false;
}

int solve(TreeNode* root, vector<int>& nodes) {
    vector<int> common;
    bool first = true;
    for (int target : nodes) {
        vector<int> path;
        pathToTarget(root, target, path);
        if (first) {
            common = path;
            first = false;
        } else {
            size_t k = 0;
            while (k < common.size() && k < path.size() && common[k] == path[k]) k++;
            common.resize(k);
        }
    }
    return common.back();
}
