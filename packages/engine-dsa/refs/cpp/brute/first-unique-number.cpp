vector<int> solve(vector<int>& nums, vector<Op>& ops) {
    vector<int> all;
    for (int x : nums) all.push_back(x);
    vector<int> out;
    for (Op& o : ops) {
        if (o.op == "show") {
            int found = -1;
            for (int x : all) {
                int seen = 0;
                for (int y : all) {
                    if (y == x) seen++;
                }
                if (seen == 1) {
                    found = x;
                    break;
                }
            }
            out.push_back(found);
        } else {
            all.push_back(o.a1);
        }
    }
    return out;
}
