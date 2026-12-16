vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    int n = nums.size();
    vector<int> ans;
    for (auto& qr : queries) {
        int time = qr[0], index = qr[1];
        deque<int> arr(nums.begin(), nums.end());
        bool shrinking = true;
        for (int minute = 1; minute <= time; minute++) {
            if (shrinking) {
                if (!arr.empty()) arr.pop_front();
            } else arr.push_back(nums[arr.size()]);
            if (arr.empty()) shrinking = false;
            else if ((int)arr.size() == n) shrinking = true;
        }
        ans.push_back(index < (int)arr.size() ? arr[index] : -1);
    }
    return ans;
}
