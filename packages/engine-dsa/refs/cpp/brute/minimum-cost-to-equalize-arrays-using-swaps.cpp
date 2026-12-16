int solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> a = nums1, b = nums2;
    vector<int> all = a;
    all.insert(all.end(), b.begin(), b.end());
    auto count = [](const vector<int>& arr, int v) {
        int c = 0;
        for (int x : arr) {
            if (x == v) c++;
        }
        return c;
    };
    for (int v : all) {
        if (count(all, v) % 2 == 1) return -1;
    }
    auto surplus = [&](const vector<int>& from, const vector<int>& other) {
        for (size_t i = 0; i < from.size(); i++) {
            if (count(from, from[i]) > count(other, from[i])) return (int)i;
        }
        return -1;
    };
    int cost = 0;
    int i = surplus(a, b);
    while (i != -1) {
        int j = surplus(b, a);
        swap(a[i], b[j]);
        cost++;
        i = surplus(a, b);
    }
    return cost;
}
