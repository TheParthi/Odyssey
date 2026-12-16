static int lisEnd(const vector<int>& nums, int i) {
    int best = 1;
    for (int j = 0; j < i; j++) if (nums[j] < nums[i]) best = max(best, lisEnd(nums, j) + 1);
    return best;
}

int solve(vector<int>& nums) {
    int answer = 0;
    for (int i = 0; i < (int)nums.size(); i++) answer = max(answer, lisEnd(nums, i));
    return answer;
}
