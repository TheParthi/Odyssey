static void walkT(TreeNode* node, int col, int row, vector<array<int, 4>>& cells) {
    if (!node) return;
    cells.push_back({col, row, (int)cells.size(), node->val});
    walkT(node->left, col - 1, row + 1, cells);
    walkT(node->right, col + 1, row + 1, cells);
}

vector<int> solve(TreeNode* tree) {
    vector<array<int, 4>> cells;
    walkT(tree, 0, 0, cells);
    sort(cells.begin(), cells.end());
    vector<int> out;
    for (size_t i = 0; i < cells.size(); i++) {
        if (i == 0 || cells[i][0] != cells[i - 1][0]) out.push_back(cells[i][3]);
    }
    return out;
}
