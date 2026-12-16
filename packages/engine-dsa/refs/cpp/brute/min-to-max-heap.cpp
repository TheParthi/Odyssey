vector<int> solve(vector<int>& nums) {
    vector<int> h;
    for (int x : nums) {
        h.push_back(x);
        int i = h.size() - 1;
        while (i > 0 && h[(i - 1) >> 1] < h[i]) {
            int p = (i - 1) >> 1;
            swap(h[p], h[i]);
            i = p;
        }
    }
    return h;
}
