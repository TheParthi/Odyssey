static void walkLeafPaths(TreeNode* node, const vector<int>& path, int k, vector<vector<int>>& leafPaths, vector<int>& pathK) {
    if (node == nullptr) return;
    vector<int> here = path;
    here.push_back(node->val);
    if (node->val == k) pathK = here;
    if (node->left == nullptr && node->right == nullptr) leafPaths.push_back(here);
    walkLeafPaths(node->left, here, k, leafPaths, pathK);
    walkLeafPaths(node->right, here, k, leafPaths, pathK);
}

int solve(TreeNode* root, int k) {
    vector<vector<int>> leafPaths;
    vector<int> pathK;
    walkLeafPaths(root, {}, k, leafPaths, pathK);
    int best = -1;
    long long bestDist = LLONG_MAX;
    for (auto& leaf : leafPaths) {
        size_t common = 0;
        while (common < leaf.size() && common < pathK.size() && leaf[common] == pathK[common]) common++;
        long long dist = (long long)leaf.size() + (long long)pathK.size() - 2LL * common;
        int val = leaf.back();
        if (dist < bestDist || (dist == bestDist && val < best)) {
            best = val;
            bestDist = dist;
        }
    }
    return best;
}
