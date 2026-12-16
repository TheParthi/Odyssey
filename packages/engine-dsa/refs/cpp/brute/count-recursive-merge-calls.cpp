void splitPiece(int len, int depth, int& calls, int& deepest) {
    calls++;
    deepest = max(deepest, depth);
    if (len <= 1) return;
    splitPiece(len / 2, depth + 1, calls, deepest);
    splitPiece(len - len / 2, depth + 1, calls, deepest);
}

vector<vector<int>> solve(vector<int>& queries) {
    vector<vector<int>> out;
    for (int n : queries) {
        int calls = 0, deepest = 0;
        splitPiece(n, 1, calls, deepest);
        out.push_back({calls, deepest});
    }
    return out;
}
