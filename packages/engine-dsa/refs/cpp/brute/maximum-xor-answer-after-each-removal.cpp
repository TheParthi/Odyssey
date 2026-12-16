vector<int> solve(vector<int>& nums, int maximumBit) {
    int limit = 1 << maximumBit;
    vector<int> answer;
    for (int len = nums.size(); len >= 1; len--) {
        int x = 0;
        for (int i = 0; i < len; i++) x ^= nums[i];
        int bestK = 0;
        for (int k = 0; k < limit; k++) if ((x ^ k) > (x ^ bestK)) bestK = k;
        answer.push_back(bestK);
    }
    return answer;
}
