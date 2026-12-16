static bool hasValue(const vector<int>& a, int v) {
    for (int x : a) if (x == v) return true;
    return false;
}

vector<int> solve(vector<int>& nums1, vector<int>& nums2) {
    vector<int> result;
    for (int x : nums1) {
        if (!hasValue(nums2, x) && !hasValue(result, x)) result.push_back(x);
    }
    for (int y : nums2) {
        if (!hasValue(nums1, y) && !hasValue(result, y)) result.push_back(y);
    }
    sort(result.begin(), result.end());
    return result;
}
