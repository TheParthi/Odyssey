vector<int> solve(vector<int>& nums, int m) {
    vector<int> answer;
    for (size_t i = 0; i < nums.size(); i++) {
        int best = 0;
        for (size_t j = 0; j < nums.size(); j++) {
            int diff = 0;
            for (int b = 0; b < m; b++) if (((nums[i] >> b) & 1) != ((nums[j] >> b) & 1)) diff++;
            best = max(best, diff);
        }
        answer.push_back(best);
    }
    return answer;
}
