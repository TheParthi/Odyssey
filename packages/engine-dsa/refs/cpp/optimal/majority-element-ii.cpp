vector<int> solve(vector<int>& nums) {
    optional<int> el1, el2;
    int c1 = 0, c2 = 0;
    for (int x : nums) {
        if (c1 == 0 && el2 != x) { el1 = x; c1 = 1; }
        else if (c2 == 0 && el1 != x) { el2 = x; c2 = 1; }
        else if (el1 == x) c1++;
        else if (el2 == x) c2++;
        else { c1--; c2--; }
    }
    vector<int> res;
    for (auto el : {el1, el2}) {
        if (!el) continue;
        int count = 0;
        for (int x : nums) if (x == *el) count++;
        if (count > (int)nums.size() / 3) res.push_back(*el);
    }
    sort(res.begin(), res.end());
    return res;
}
