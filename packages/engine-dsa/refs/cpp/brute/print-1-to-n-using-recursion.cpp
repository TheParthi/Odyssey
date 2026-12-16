static void showUp(int i, int n, vector<int>& out) {
    if (i > n) return;
    out.push_back(i);
    showUp(i + 1, n, out);
}

vector<int> solve(int n) {
    vector<int> out;
    showUp(1, n, out);
    return out;
}
