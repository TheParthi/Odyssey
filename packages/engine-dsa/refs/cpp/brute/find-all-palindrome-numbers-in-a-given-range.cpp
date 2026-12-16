vector<int> solve(int lo, int hi) {
    vector<int> out;
    for (int x = lo; x <= hi; x++) {
        string s = to_string(x);
        string back = s;
        reverse(back.begin(), back.end());
        if (s == back) out.push_back(x);
    }
    return out;
}
