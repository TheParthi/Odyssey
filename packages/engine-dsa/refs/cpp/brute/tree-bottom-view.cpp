static void walkB(TreeNode* node, int col, int row, vector<array<int, 4>>& cells) {
    if (!node) return;
    cells.push_back({col, row, (int)cells.size(), node->val});
    walkB(node->left, col - 1, row + 1, cells);
    walkB(node->right, col + 1, row + 1, cells);
}

vector<int> solve(TreeNode* tree) {
    vector<array<int, 4>> cells;
    walkB(tree, 0, 0, cells);
    sort(cells.begin(), cells.end());
    vector<int> out;
    for (size_t i = 0; i < cells.size(); i++) {
        if (i + 1 == cells.size() || cells[i][0] != cells[i + 1][0]) out.push_back(cells[i][3]);
    }
    return out;
}
