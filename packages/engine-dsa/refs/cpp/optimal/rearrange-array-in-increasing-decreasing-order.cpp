vector<int> solve(vector<int>& arr) {
    vector<int> out = arr;
    int h = out.size() / 2;
    sort(out.begin(), out.begin() + h);
    sort(out.begin() + h, out.end(), greater<int>());
    return out;
}
