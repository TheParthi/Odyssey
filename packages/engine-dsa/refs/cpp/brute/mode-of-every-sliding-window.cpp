vector<int> solve(vector<int>& nums, int k) {
    vector<int> out;
    for (int s = 0; s + k <= (int)nums.size(); s++) {
        map<int, int> cnt;
        for (int j = s; j < s + k; j++) cnt[nums[j]]++;
        int best = nums[s];
        for (auto& [v, f] : cnt) {
            int fb = cnt[best];
            if (f > fb || (f == fb && v < best)) best = v;
        }
        out.push_back(best);
    }
    return out;
}
