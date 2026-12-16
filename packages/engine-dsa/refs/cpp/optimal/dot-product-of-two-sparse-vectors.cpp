class SparseVector {
public:
    vector<pair<int, int>> pairs;

    SparseVector(const vector<int>& nums) {
        for (int i = 0; i < (int)nums.size(); i++) if (nums[i] != 0) pairs.push_back({i, nums[i]});
    }

    int dotProduct(const SparseVector& vec) const {
        const auto& p = pairs;
        const auto& q = vec.pairs;
        size_t i = 0, j = 0;
        int sum = 0;
        while (i < p.size() && j < q.size()) {
            if (p[i].first == q[j].first) {
                sum += p[i].second * q[j].second;
                i++;
                j++;
            } else if (p[i].first < q[j].first) {
                i++;
            } else {
                j++;
            }
        }
        return sum;
    }
};

int solve(vector<int>& nums1, vector<int>& nums2) {
    return SparseVector(nums1).dotProduct(SparseVector(nums2));
}
