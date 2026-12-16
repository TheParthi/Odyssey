static void showUp(int i, vector<int>& out) {
    if (i == 0) return;
    showUp(i - 1, out);
    out.push_back(i);
}

vector<int> solve(int n) {
    vector<int> out;
    showUp(n, out);
    return out;
}
