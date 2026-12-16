static long long pickPairs(vector<int>& nums1, vector<int>& nums2, int a, int b, int left) {
    if (left == 0) return 0;
    bool found = false;
    long long best = 0;
    for (int i = a; (int)nums1.size() - i >= left; i++) {
        for (int j = b; (int)nums2.size() - j >= left; j++) {
            long long here = (long long)nums1[i] * nums2[j] + pickPairs(nums1, nums2, i + 1, j + 1, left - 1);
            if (!found || here > best) {
                best = here;
                found = true;
            }
        }
    }
    return best;
}

long long solve(vector<int>& nums1, vector<int>& nums2, int k) {
    return pickPairs(nums1, nums2, 0, 0, k);
}
