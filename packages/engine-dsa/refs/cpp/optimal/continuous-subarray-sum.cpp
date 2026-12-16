bool solve(vector<int>& nums, int k) {
    unordered_map<int, int> first;
    first[0] = -1;
    int rem = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        rem = (rem + nums[i]) % k;
        auto it = first.find(rem);
        if (it == first.end()) first[rem] = i;
        else if (i - it->second >= 2) return true;
    }
    return false;
}
