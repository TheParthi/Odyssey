vector<int> solve(vector<int>& nums) {
    vector<int> rest = nums, out;
    while (!rest.empty()) {
        size_t m = 0;
        for (size_t k = 1; k < rest.size(); k++) if (rest[k] < rest[m]) m = k;
        out.push_back(rest[m]);
        rest.erase(rest.begin() + m);
    }
    return out;
}
