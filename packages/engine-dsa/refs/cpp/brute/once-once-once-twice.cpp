vector<long long> solve(vector<long long>& nums) {
    long long once = 0, twice = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        int c = 0;
        for (size_t j = 0; j < nums.size(); j++) {
            if (nums[j] == nums[i]) c++;
        }
        if (c == 1) once = nums[i];
        else if (c == 2) twice = nums[i];
    }
    return {once, twice};
}
