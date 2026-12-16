int solve(vector<int>& nums) {
    vector<int> tops;
    for (int x : nums) {
        int pick = -1;
        for (int t = 0; t < (int) tops.size(); t++) {
            if (tops[t] > x && (pick == -1 || tops[t] < tops[pick])) pick = t;
        }
        if (pick == -1) tops.push_back(x);
        else tops[pick] = x;
    }
    return tops.size();
}
