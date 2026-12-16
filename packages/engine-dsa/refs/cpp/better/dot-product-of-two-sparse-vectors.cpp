class SparseVectorBetter {
public:
    unordered_map<int, int> mp;

    SparseVectorBetter(vector<int>& nums) {
        for (int i = 0; i < (int)nums.size(); i++) if (nums[i] != 0) mp[i] = nums[i];
    }

    int dotProduct(SparseVectorBetter& vec) {
        unordered_map<int, int>* small = &mp;
        unordered_map<int, int>* large = &vec.mp;
        if (small->size() > large->size()) swap(small, large);
        int sum = 0;
        for (auto& [i, x] : *small) {
            auto it = large->find(i);
            if (it != large->end()) sum += x * it->second;
        }
        return sum;
    }
};

int solve(vector<int>& nums1, vector<int>& nums2) {
    SparseVectorBetter a(nums1), b(nums2);
    return a.dotProduct(b);
}
