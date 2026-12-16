vector<int> solve(vector<int>& nums) {
    long long diff = 0, sqDiff = 0;
    for (int i = 0; i < (int)nums.size(); i++) {
        diff += nums[i] - (i + 1);
        sqDiff += (long long)nums[i] * nums[i] - (long long)(i + 1) * (i + 1);
    }
    long long sum = sqDiff / diff;
    long long repeating = (diff + sum) / 2;
    long long missing = repeating - diff;
    return {(int)repeating, (int)missing};
}
