vector<int> solve(vector<int>& nums) {
    auto bits = [](int x) {
        string s;
        while (x > 0) {
            s += char('0' + (x & 1));
            x >>= 1;
        }
        return s;
    };
    auto isPalindrome = [&](int x) {
        string s = bits(x);
        string r = s;
        reverse(r.begin(), r.end());
        return s == r;
    };
    vector<int> ans;
    for (int x : nums) {
        int d = 0;
        bool found = false;
        while (!found) {
            if (x - d >= 1 && isPalindrome(x - d)) found = true;
            else if (isPalindrome(x + d)) found = true;
            else d++;
        }
        ans.push_back(d);
    }
    return ans;
}
