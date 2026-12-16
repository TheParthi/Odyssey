static void walkCells(TreeNode* node, int row, int col, vector<array<int, 4>>& cells) {
    if (node == nullptr) return;
    cells.push_back({col, row, (int)cells.size(), node->val});
    walkCells(node->left, row + 1, col - 1, cells);
    walkCells(node->right, row + 1, col + 1, cells);
}

vector<vector<int>> solve(TreeNode* root) {
    vector<array<int, 4>> cells;
    walkCells(root, 0, 0, cells);
    sort(cells.begin(), cells.end());
    vector<vector<int>> out;
    bool first = true;
    int last = 0;
    for (auto& cell : cells) {
        if (first || cell[0] != last) {
            out.push_back({});
            last = cell[0];
            first = false;
        }
        out.back().push_back(cell[3]);
    }
    return out;
}
