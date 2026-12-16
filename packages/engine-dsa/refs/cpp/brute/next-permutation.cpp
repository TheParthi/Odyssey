void buildPerms(const vector<int>& nums, vector<bool>& used, string& cur, int depth, vector<string>& perms) {
    if (depth == (int)nums.size()) { perms.push_back(cur); return; }
    for (size_t k = 0; k < nums.size(); k++) {
        if (used[k]) continue;
        used[k] = true;
        size_t len = cur.size();
        cur += to_string(nums[k]);
        buildPerms(nums, used, cur, depth + 1, perms);
        cur.resize(len);
        used[k] = false;
    }
}

vector<int> solve(vector<int>& nums) {
    vector<string> perms;
    vector<bool> used(nums.size(), false);
    string cur;
    buildPerms(nums, used, cur, 0, perms);
    sort(perms.begin(), perms.end());
    string me;
    for (int x : nums) me += to_string(x);
    string next = perms[0];
    for (auto& p : perms) if (p > me) { next = p; break; }
    vector<int> out;
    for (char c : next) out.push_back(c - '0');
    return out;
}
