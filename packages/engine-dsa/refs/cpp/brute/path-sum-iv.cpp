int solve(vector<int>& nums) {
    int total = 0;
    for (int code : nums) {
        int depth = code / 100;
        int pos = code / 10 % 10;
        bool hasChild = any_of(nums.begin(), nums.end(), [&](int c) {
            return c / 100 == depth + 1 && (c / 10 % 10 + 1) / 2 == pos;
        });
        if (hasChild) continue;
        int d = depth, p = pos, sum = 0;
        while (d >= 1) {
            auto found = find_if(nums.begin(), nums.end(), [&](int c) { return c / 100 == d && c / 10 % 10 == p; });
            sum += *found % 10;
            d--;
            p = (p + 1) / 2;
        }
        total += sum;
    }
    return total;
}
