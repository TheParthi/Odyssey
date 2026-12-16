class TwoSum {
    vector<int> nums;
public:
    void add(int number) { nums.push_back(number); }
    bool find(int value) {
        for (size_t i = 0; i < nums.size(); i++) {
            for (size_t j = i + 1; j < nums.size(); j++) {
                if ((long long)nums[i] + nums[j] == value) {
                    return true;
                }
            }
        }
        return false;
    }
};

vector<bool> solve(vector<Op>& ops) {
    TwoSum sums;
    vector<bool> out;
    for (auto& o : ops) {
        if (o.op == "add") {
            sums.add(o.a1);
        } else {
            out.push_back(sums.find(o.a1));
        }
    }
    return out;
}
