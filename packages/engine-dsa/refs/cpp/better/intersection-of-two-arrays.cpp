vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> a = nums1, b = nums2;
    sort(a.begin(), a.end());
    sort(b.begin(), b.end());
    vector<int> res;
    size_t i = 0, j = 0;
    while (i < a.size() && j < b.size()) {
        if (a[i] < b[j]) i++;
        else if (a[i] > b[j]) j++;
        else {
            if (res.empty() || res.back() != a[i]) res.push_back(a[i]);
            i++;
            j++;
        }
    }
    return res;
}
