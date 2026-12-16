static int countAt(const vector<int>& tree, size_t i) {
    if (i >= tree.size()) return 0;
    return 1 + countAt(tree, 2 * i + 1) + countAt(tree, 2 * i + 2);
}

int solve(vector<int>& tree) {
    return countAt(tree, 0);
}
