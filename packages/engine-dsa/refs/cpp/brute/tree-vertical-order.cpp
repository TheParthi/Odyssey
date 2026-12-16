static void walkV(TreeNode* node, int col, int row, vector<array<int, 3>>& cells) {
    if (!node) return;
    cells.push_back({col, row, node->val});
    walkV(node->left, col - 1, row + 1, cells);
    walkV(node->right, col + 1, row + 1, cells);
}

vector<vector<int>> solve(TreeNode* tree) {
    vector<array<int, 3>> cells;
    walkV(tree, 0, 0, cells);
    sort(cells.begin(), cells.end());
    vector<vector<int>> out;
    for (size_t i = 0; i < cells.size(); i++) {
        if (i == 0 || cells[i][0] != cells[i - 1][0]) out.push_back({});
        out.back().push_back(cells[i][2]);
    }
    return out;
}
