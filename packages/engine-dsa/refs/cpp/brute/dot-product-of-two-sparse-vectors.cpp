class SparseVectorBrute {
public:
    vector<int> nums;

    SparseVectorBrute(vector<int>& nums) : nums(nums) {}

    int dotProduct(SparseVectorBrute& vec) {
        int sum = 0;
        for (size_t i = 0; i < nums.size(); i++) sum += nums[i] * vec.nums[i];
        return sum;
    }
};

int solve(vector<int>& nums1, vector<int>& nums2) {
    SparseVectorBrute a(nums1), b(nums2);
    return a.dotProduct(b);
}
