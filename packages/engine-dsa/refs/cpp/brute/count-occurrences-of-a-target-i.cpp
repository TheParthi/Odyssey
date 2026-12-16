int solve(vector<int>& nums, int target) {
    vector<int> rest = nums;
    int count = 0;
    auto at = find(rest.begin(), rest.end(), target);
    while (at != rest.end()) {
        rest.erase(at);
        count++;
        at = find(rest.begin(), rest.end(), target);
    }
    return count;
}
