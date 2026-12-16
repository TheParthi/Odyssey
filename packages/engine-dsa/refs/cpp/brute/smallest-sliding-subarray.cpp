vector<int> solve(vector<int>& nums, int k) {
    vector<int> out;
    for (int s = 0; s + k <= (int)nums.size(); s++) {
        vector<int> win(nums.begin() + s, nums.begin() + s + k);
        vector<int> sorted = win;
        sort(sorted.begin(), sorted.end());
        int left = 0;
        while (left < k && win[left] == sorted[left]) left++;
        if (left == k) {
            out.push_back(0);
            continue;
        }
        int right = k - 1;
        while (win[right] == sorted[right]) right--;
        out.push_back(right - left + 1);
    }
    return out;
}
