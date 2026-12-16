vector<vector<int>> solve(TreeNode* tree) {
    vector<vector<int>> out;
    if (tree == nullptr) return out;
    unordered_map<int, vector<int>> cols;
    int minCol = 0, maxCol = 0;
    vector<pair<TreeNode*, int>> level = {{tree, 0}};
    while (!level.empty()) {
        map<int, vector<int>> rowCells;
        vector<pair<TreeNode*, int>> next;
        for (auto& [node, col] : level) {
            rowCells[col].push_back(node->val);
            minCol = min(minCol, col);
            maxCol = max(maxCol, col);
            if (node->left) next.push_back({node->left, col - 1});
            if (node->right) next.push_back({node->right, col + 1});
        }
        for (auto& [col, vals] : rowCells) {
            sort(vals.begin(), vals.end());
            auto& dst = cols[col];
            dst.insert(dst.end(), vals.begin(), vals.end());
        }
        level = next;
    }
    for (int c = minCol; c <= maxCol; c++) out.push_back(cols[c]);
    return out;
}
