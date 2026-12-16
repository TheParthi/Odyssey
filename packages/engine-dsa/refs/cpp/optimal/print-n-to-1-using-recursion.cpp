static void downFrom(int k, vector<int>& out) {
    if (k == 0) return;
    out.push_back(k);
    downFrom(k - 1, out);
}

vector<int> solve(int n) {
    vector<int> out;
    downFrom(n, out);
    return out;
}
